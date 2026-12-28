// Policy-compliant Indian city search using an offline directory + OpenStreetMap Nominatim.
// Strictly follows OSM Nominatim rules: explicit submit only (no autocomplete), 1 req/sec limit, local caching.

const CUSTOM_CITIES_KEY = 'swachh-bharat-quest-custom-cities-v1'
const SEARCH_CACHE_KEY = 'swachh-bharat-quest-osm-cache-v1'
const NOMINATIM_TIMEOUT_MS = 8000

let lastOsmRequestAt = 0

function getScopedCustomCitiesKey(scope = 'guest') {
  return scope && scope !== 'guest' ? `${CUSTOM_CITIES_KEY}:${scope}` : CUSTOM_CITIES_KEY
}

// Instant offline catalog of major Indian cities (0ms search, zero API calls!).
export const POPULAR_INDIAN_CITIES = [
  { name: 'Mumbai', state: 'Maharashtra', nickname: 'City of Dreams', lat: 19.076, lng: 72.8777, landmark: 'Marine Drive Promenade' },
  { name: 'Delhi', state: 'Delhi NCR', nickname: 'The Capital', lat: 28.6139, lng: 77.209, landmark: 'India Gate Kartavya Path' },
  { name: 'Hyderabad', state: 'Telangana', nickname: 'City of Pearls', lat: 17.385, lng: 78.4867, landmark: 'Hussain Sagar Tank Bund' },
  { name: 'Ahmedabad', state: 'Gujarat', nickname: 'Heritage City', lat: 23.0225, lng: 72.5714, landmark: 'Sabarmati Riverfront' },
  { name: 'Surat', state: 'Gujarat', nickname: 'Diamond City', lat: 21.1702, lng: 72.8311, landmark: 'Dumas Coastal Strip' },
  { name: 'Lucknow', state: 'Uttar Pradesh', nickname: 'City of Nawabs', lat: 26.8467, lng: 80.9462, landmark: 'Gomti Riverfront Park' },
  { name: 'Bhopal', state: 'Madhya Pradesh', nickname: 'City of Lakes', lat: 23.2599, lng: 77.4126, landmark: 'Upper Lake VIP Road' },
  { name: 'Patna', state: 'Bihar', nickname: 'Ancient Pataliputra', lat: 25.5941, lng: 85.1376, landmark: 'Ganga Marine Drive' },
  { name: 'Mysuru', state: 'Karnataka', nickname: 'Palace City', lat: 12.2958, lng: 76.6394, landmark: 'Mysore Palace Plaza' },
  { name: 'Guwahati', state: 'Assam', nickname: 'Gateway to Northeast', lat: 26.1445, lng: 91.7362, landmark: 'Brahmaputra Heritage Ghat' },
  { name: 'Udaipur', state: 'Rajasthan', nickname: 'City of Lakes', lat: 24.5854, lng: 73.7125, landmark: 'Fateh Sagar Lakefront' },
  { name: 'Chandigarh', state: 'Chandigarh', nickname: 'The City Beautiful', lat: 30.7333, lng: 76.7794, landmark: 'Sukhna Lake Promenade' },
  { name: 'Visakhapatnam', state: 'Andhra Pradesh', nickname: 'Jewel of East Coast', lat: 17.6868, lng: 83.2185, landmark: 'RK Beach Boulevard' },
  { name: 'Nagpur', state: 'Maharashtra', nickname: 'Orange City', lat: 21.1458, lng: 79.0882, landmark: 'Futala Lake Square' },
  { name: 'Coimbatore', state: 'Tamil Nadu', nickname: 'Manchester of South', lat: 11.0168, lng: 76.9558, landmark: 'Race Course Loop' },
  { name: 'Shimla', state: 'Himachal Pradesh', nickname: 'Queen of Hills', lat: 31.1048, lng: 77.1734, landmark: 'The Ridge Mall Road' },
  { name: 'Dehradun', state: 'Uttarakhand', nickname: 'Doon Valley', lat: 30.3165, lng: 78.0322, landmark: 'Clock Tower Plaza' },
  { name: 'Bhubaneswar', state: 'Odisha', nickname: 'Temple City', lat: 20.2961, lng: 85.8245, landmark: 'Kalinga Heritage Square' },
]

// Deterministic hash from city name so every searched city gets unique, repeatable stats & theme!
export function hashString(str = '') {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0
  }
  return hash
}

export function slugifyCity(name = '') {
  const cleanName = String(name).trim()
  if (!cleanName) return ''
  const slug = cleanName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '')
  if (slug.length >= 2) return slug
  return `city-${hashString(cleanName.toLowerCase())}`.slice(0, 40)
}

// Convert any searched Indian location into a full playable city object (zero budgets!).
export function buildCustomCity({ name, state, nickname, lat, lng, landmark }) {
  const cleanName = name.trim()
  const seed = hashString(cleanName.toLowerCase())
  const cleanlinessScore = 36 + (seed % 34) // 36–69 so players have real cleanup work!
  const wasteSegregationRate = 28 + ((seed >>> 2) % 35)
  const waterConservationScore = 26 + ((seed >>> 4) % 36)
  const publicParticipation = 40 + ((seed >>> 6) % 35)
  const population = 400000 + ((seed % 90) * 100000)

  const id = slugifyCity(cleanName)

  return {
    id,
    name: cleanName,
    state: state || 'India',
    nickname: nickname || 'Swachh City',
    coordinates: [Number(lat), Number(lng)],
    isCustom: true,
    stats: {
      population,
      cleanlinessScore,
      wasteSegregationRate,
      waterConservationScore,
      publicParticipation,
    },
    landmark: {
      id: `${id}-landmark`,
      name: landmark || `${cleanName} Heritage Square`,
      description: `Defend and keep ${cleanName}'s signature public space spotless across all 50 levels.`,
    },
  }
}

export function loadCustomCities(scope = 'guest') {
  if (typeof localStorage === 'undefined') return []
  try {
    const raw = localStorage.getItem(getScopedCustomCitiesKey(scope))
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveCustomCities(cities = [], scope = 'guest') {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(getScopedCustomCitiesKey(scope), JSON.stringify(cities))
  } catch {
    // Ignore storage limits.
  }
}

function readSearchCache() {
  if (typeof localStorage === 'undefined') return {}
  try {
    return JSON.parse(localStorage.getItem(SEARCH_CACHE_KEY) || '{}')
  } catch {
    return {}
  }
}

function writeSearchCache(cache) {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(SEARCH_CACHE_KEY, JSON.stringify(cache))
  } catch {
    // Ignore storage limits.
  }
}

// Explicit-submit search: instant offline directory first, then cached OpenStreetMap Nominatim.
export async function searchIndianCities(rawQuery) {
  const query = rawQuery.trim()
  if (query.length < 2) return { results: [], source: 'empty' }

  const lower = query.toLowerCase()
  const localMatches = POPULAR_INDIAN_CITIES.filter((c) =>
    c.name.toLowerCase().includes(lower),
  )

  if (localMatches.length > 0) {
    return { results: localMatches, source: 'directory' }
  }

  // Check localStorage cache before calling Nominatim (guard Object.prototype keys like "constructor")
  const cache = readSearchCache()
  if (Object.hasOwn(cache, lower) && Array.isArray(cache[lower])) {
    return { results: cache[lower], source: 'cache' }
  }

  // Respect OSM 1 req/sec rate limit (reserve slot BEFORE awaiting to avoid races)
  const waitMs = Math.max(0, 1100 - (Date.now() - lastOsmRequestAt))
  lastOsmRequestAt = Date.now() + waitMs
  if (waitMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, waitMs))
  }

  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query + ', India')}&format=json&addressdetails=1&limit=5&countrycodes=in`
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), NOMINATIM_TIMEOUT_MS)

  let response
  try {
    response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
      },
    })
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error('City search timed out — please check your connection and try again.')
    }
    throw err
  } finally {
    clearTimeout(timeoutId)
  }

  if (!response.ok) {
    throw new Error('Search service busy — please try again in a moment.')
  }

  const data = await response.json()
  const mapped = data
    .map((item) => {
      const addr = item.address || {}
      const name =
        addr.city ||
        addr.town ||
        addr.village ||
        addr.county ||
        item.display_name.split(',')[0]
      return {
        name,
        state: addr.state || 'India',
        nickname: addr.state_district || 'Custom Swachh City',
        lat: parseFloat(item.lat),
        lng: parseFloat(item.lon),
        landmark: `${name} Central Square`,
      }
    })
    .filter((c) => Number.isFinite(c.lat) && Number.isFinite(c.lng))

  // Only cache non-empty results and keep cache bounded to 40 queries.
  if (mapped.length > 0) {
    const keys = Object.keys(cache)
    if (keys.length >= 40) delete cache[keys[0]]
    cache[lower] = mapped
    writeSearchCache(cache)
  }

  return { results: mapped, source: 'osm' }
}
