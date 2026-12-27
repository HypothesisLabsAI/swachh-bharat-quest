import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DEFAULT_CITIES_DIR = path.resolve(__dirname, '../src/data/cities')

const REQUIRED_TOP_KEYS = [
  'id',
  'name',
  'state',
  'nickname',
  'coordinates',
  'stats',
  'landmark',
]
const REQUIRED_STAT_KEYS = [
  'population',
  'cleanlinessScore',
  'wasteSegregationRate',
  'waterConservationScore',
  'publicParticipation',
]
const REQUIRED_LANDMARK_KEYS = ['id', 'name', 'description']

function isPlainObject(val) {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val)
}

function checkStringLen(val, min, max, field, errors) {
  if (typeof val !== 'string' || val.trim().length < min || val.trim().length > max) {
    errors.push(`${field}: must be a string between ${min} and ${max} chars`)
  }
}

export function validateCitiesDir(citiesDir = DEFAULT_CITIES_DIR) {
  const errors = []
  if (!fs.existsSync(citiesDir)) {
    return { validCount: 0, fileCount: 0, errors: [`Missing directory: ${citiesDir}`] }
  }

  const files = fs
    .readdirSync(citiesDir)
    .filter((f) => f.endsWith('.json'))
    .sort()

  if (files.length === 0) {
    return { validCount: 0, fileCount: 0, errors: ['No *.json city files found in src/data/cities/'] }
  }

  const seenIds = new Map()
  const seenLandmarks = new Map()
  const seenCoords = new Map()
  let validCount = 0

  for (const file of files) {
    const fileErrors = []
    const fullPath = path.join(citiesDir, file)
    const slug = file.replace(/\.json$/, '')

    if (!/^[a-z0-9-]+$/.test(slug)) {
      fileErrors.push('filename must be lowercase alphanumeric/hyphens (e.g., jaipur.json)')
    }

    let data
    try {
      data = JSON.parse(fs.readFileSync(fullPath, 'utf8'))
    } catch (err) {
      errors.push(`[FAIL] ${file} -> Invalid JSON syntax (${err.message})`)
      continue
    }

    if (!isPlainObject(data)) {
      errors.push(`[FAIL] ${file} -> Root JSON value must be an object`)
      continue
    }

    for (const key of Object.keys(data)) {
      if (!REQUIRED_TOP_KEYS.includes(key)) {
        fileErrors.push(`Legacy/unknown top-level key "${key}" is not allowed`)
      }
    }
    for (const reqKey of REQUIRED_TOP_KEYS) {
      if (!(reqKey in data)) {
        fileErrors.push(`Missing required field "${reqKey}"`)
      }
    }

    if (typeof data.id !== 'string' || !/^[a-z0-9-]+$/.test(data.id)) {
      fileErrors.push('id: must match ^[a-z0-9-]+$')
    } else if (data.id !== slug) {
      fileErrors.push(`id "${data.id}" must match filename "${slug}"`)
    } else if (seenIds.has(data.id)) {
      fileErrors.push(`Duplicate id "${data.id}" (already in ${seenIds.get(data.id)})`)
    } else {
      seenIds.set(data.id, file)
    }

    checkStringLen(data.name, 2, 40, 'name', fileErrors)
    checkStringLen(data.state, 2, 40, 'state', fileErrors)
    checkStringLen(data.nickname, 2, 50, 'nickname', fileErrors)

    if (!Array.isArray(data.coordinates) || data.coordinates.length !== 2) {
      fileErrors.push('coordinates: must be [latitude, longitude]')
    } else {
      const [lat, lng] = data.coordinates
      if (typeof lat !== 'number' || !Number.isFinite(lat) || typeof lng !== 'number' || !Number.isFinite(lng)) {
        fileErrors.push('coordinates: lat and lng must be finite numbers')
      } else {
        if (lat < 6.5 || lat > 37.5 || lng < 68.0 || lng > 97.5) {
          fileErrors.push(`coordinates [${lat}, ${lng}] outside India bounds [6.5..37.5, 68.0..97.5] (check lat/lng order!)`)
        }
        const coordKey = `${lat.toFixed(4)},${lng.toFixed(4)}`
        if (seenCoords.has(coordKey)) {
          fileErrors.push(`Duplicate coordinates [${coordKey}] (already in ${seenCoords.get(coordKey)})`)
        } else {
          seenCoords.set(coordKey, file)
        }
      }
    }

    if (!isPlainObject(data.stats)) {
      fileErrors.push('stats: must be an object')
    } else {
      for (const key of Object.keys(data.stats)) {
        if (!REQUIRED_STAT_KEYS.includes(key)) {
          fileErrors.push(`stats.${key}: legacy/unknown field not allowed`)
        }
      }
      for (const key of REQUIRED_STAT_KEYS) {
        if (!(key in data.stats)) {
          fileErrors.push(`stats.${key}: missing required field`)
          continue
        }
        const val = data.stats[key]
        if (key === 'population') {
          if (!Number.isInteger(val) || val < 10000 || val > 50000000) {
            fileErrors.push('stats.population: must be an integer between 10,000 and 50,000,000')
          }
        } else if (!Number.isInteger(val) || val < 0 || val > 100) {
          fileErrors.push(`stats.${key}: must be an integer 0..100`)
        }
      }
    }

    if (!isPlainObject(data.landmark)) {
      fileErrors.push('landmark: must be an object')
    } else {
      for (const key of Object.keys(data.landmark)) {
        if (!REQUIRED_LANDMARK_KEYS.includes(key)) {
          fileErrors.push(`landmark.${key}: unknown field not allowed`)
        }
      }
      for (const key of REQUIRED_LANDMARK_KEYS) {
        if (!(key in data.landmark)) {
          fileErrors.push(`landmark.${key}: missing required field`)
        }
      }
      if (typeof data.landmark.id !== 'string' || !/^[a-z0-9-]+$/.test(data.landmark.id)) {
        fileErrors.push('landmark.id: must match ^[a-z0-9-]+$')
      } else if (seenLandmarks.has(data.landmark.id)) {
        fileErrors.push(`Duplicate landmark.id "${data.landmark.id}" (already in ${seenLandmarks.get(data.landmark.id)})`)
      } else {
        seenLandmarks.set(data.landmark.id, file)
      }
      checkStringLen(data.landmark.name, 3, 60, 'landmark.name', fileErrors)
      checkStringLen(data.landmark.description, 10, 180, 'landmark.description', fileErrors)
    }

    if (fileErrors.length > 0) {
      for (const e of fileErrors) errors.push(`[FAIL] ${file} -> ${e}`)
    } else {
      validCount += 1
      console.log(`[PASS] ${file} (${data.name}, ${data.state})`)
    }
  }

  return { validCount, fileCount: files.length, errors }
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))
if (isCli) {
  const { validCount, fileCount, errors } = validateCitiesDir()
  if (errors.length > 0) {
    console.error('\nCity JSON validation failed:')
    for (const err of errors) console.error(`  ${err}`)
    process.exit(1)
  }
  console.log(`\nValidated ${validCount}/${fileCount} starter cities cleanly!`)
}
