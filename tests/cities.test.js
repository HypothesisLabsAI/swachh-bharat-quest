import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { validateCitiesDir } from '../scripts/validateCities.mjs'
import { MONUMENT_CITY_IDS } from '../src/game/landmarkMonuments.js'
import { normalizeCoordinates } from '../src/services/leaderboardService.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const CITIES_DIR = path.resolve(__dirname, '../src/data/cities')

test('all starter city JSON files pass schema validation without legacy budgets', () => {
  const { validCount, fileCount, errors } = validateCitiesDir(CITIES_DIR)
  assert.deepEqual(errors, [])
  assert.ok(fileCount >= 16, `Expected >= 16 starter cities, found ${fileCount}`)
  assert.equal(validCount, fileCount)

  const jsonFiles = fs.readdirSync(CITIES_DIR).filter((f) => f.endsWith('.json'))
  for (const file of jsonFiles) {
    const city = JSON.parse(fs.readFileSync(path.join(CITIES_DIR, file), 'utf8'))
    assert.equal('budgetLakhs' in city.stats, false, `${file} should remain budget-free`)
    assert.ok(normalizeCoordinates(city.coordinates), `${file} coordinates should stay in India bounds`)
    assert.ok(MONUMENT_CITY_IDS.includes(city.id), `${file} should have a matching monument silhouette`)
  }
})
