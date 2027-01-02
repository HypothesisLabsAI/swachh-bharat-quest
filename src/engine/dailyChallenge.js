// Deterministic date-seeded Daily Challenge helpers & spoiler-free emoji share grid.
// Plain JavaScript (zero external deps, zero PII).

const DAILY_TAMASHA_KEY = 'swachh-bharat-quest-daily-tamasha-v1'
const DAILY_KACHRA_KEY = 'swachh-bharat-quest-daily-kachra-v1'
const DEFAULT_SHARE_URL = 'https://swachh-bharat-quest.vercel.app/'

// Unsigned 32-bit FNV-1a string hash for seeding PRNG deterministically.
function hashSeed(str = '') {
  let h = 2166136261 >>> 0
  const input = String(str)
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  return h >>> 0
}

// Fast deterministic Mulberry32 PRNG returning [0, 1).
function createMulberry32(seedStr = '') {
  let a = hashSeed(seedStr)
  return function nextRandom() {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function seededShuffle(items = [], seedStr = '') {
  const arr = [...(Array.isArray(items) ? items : [])]
  const rand = createMulberry32(seedStr)
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

// Pick the exact same 5 scenarios & option ordering for everyone on a given YYYY-MM-DD dateKey.
export function pickDailyScenarios(pool = [], dateKey = '', count = 5) {
  if (!Array.isArray(pool) || pool.length === 0) return []
  const picked = seededShuffle(pool, `tamasha:${dateKey}`).slice(0, Math.min(count, pool.length))
  return picked.map((item, idx) => ({
    ...item,
    options: seededShuffle(item.options || [], `tamasha:${dateKey}:opts:${idx}`),
  }))
}

// Convert boolean round results ([true, false, ...]) into a spoiler-free emoji grid.
export function buildDailyEmojiGrid(results = []) {
  if (!Array.isArray(results) || results.length === 0) return ''
  return results.map((ok) => (ok ? '🟩' : '🟥')).join('')
}

// Build spoiler-free WhatsApp/X share text for Daily Swachh Tamasha.
export function buildDailyShareText({
  dateKey = '',
  cityName = 'India',
  results = [],
  origin = DEFAULT_SHARE_URL,
} = {}) {
  const safeResults = Array.isArray(results) ? results : []
  const total = safeResults.length || 5
  const rightCount = safeResults.filter(Boolean).length
  const grid = buildDailyEmojiGrid(safeResults)
  const cleanCity =
    String(cityName || 'India')
      .replace(/[\u0000-\u001F\u007F]/g, '')
      .trim()
      .slice(0, 32) || 'India'
  const cleanDate = String(dateKey || '').replace(/[^0-9-]/g, '').slice(0, 10)
  const cleanOrigin =
    String(origin || DEFAULT_SHARE_URL)
      .replace(/[\u0000-\u001F\u007F]/g, '')
      .trim() || DEFAULT_SHARE_URL

  const header = `Swachh Tamasha ${cleanDate} · ${cleanCity} ${rightCount}/${total}`
  const cta = `Play today's seed: ${cleanOrigin}`
  return [header, grid, cta].filter(Boolean).join('\n')
}

function getScopedDailyTamashaKey(scope = 'guest') {
  return scope && scope !== 'guest'
    ? `${DAILY_TAMASHA_KEY}:${scope}`
    : DAILY_TAMASHA_KEY
}

export function loadDailyTamashaResult(scope = 'guest', dateKey = '') {
  if (typeof localStorage === 'undefined' || !dateKey) return null
  try {
    const raw = localStorage.getItem(getScopedDailyTamashaKey(scope))
    const parsed = raw ? JSON.parse(raw) : null
    if (!parsed || parsed.dateKey !== dateKey || !Array.isArray(parsed.results)) {
      return null
    }
    return {
      dateKey: parsed.dateKey,
      results: parsed.results.slice(0, 20).map(Boolean),
      score: Math.max(0, Number(parsed.score) || 0),
      correct: Math.max(0, Number(parsed.correct) || 0),
      total: Math.max(1, Number(parsed.total) || parsed.results.length || 5),
      completedAt: parsed.completedAt || '',
    }
  } catch {
    return null
  }
}

export function saveDailyTamashaResult(scope = 'guest', dateKey = '', payload = null) {
  if (typeof localStorage === 'undefined' || !dateKey || !payload) return null
  const record = {
    dateKey,
    results: Array.isArray(payload.results) ? payload.results.map(Boolean) : [],
    score: Math.max(0, Number(payload.score) || 0),
    correct: Math.max(0, Number(payload.correct) || 0),
    total: Math.max(1, Number(payload.total) || 5),
    completedAt: new Date().toISOString(),
  }
  try {
    localStorage.setItem(getScopedDailyTamashaKey(scope), JSON.stringify(record))
  } catch {
    // Ignore storage quota errors.
  }
  return record
}

// Deterministic date-seeded falling bag queue for Daily Gaadiwala Aaya! Rush.
export function pickDailyKachraSequence(items = [], dateKey = '', count = 24) {
  if (!Array.isArray(items) || items.length === 0 || count <= 0) return []
  const lanes = [18, 50, 82]
  const rand = createMulberry32(`kachra:${dateKey}`)
  const sequence = []
  let prevLane = null
  for (let i = 0; i < count; i++) {
    const item = items[Math.floor(rand() * items.length)]
    const forbidden = new Set()
    if (prevLane !== null) forbidden.add(prevLane)
    if (i === count - 1 && count > 2) forbidden.add(sequence[0].lane)
    const laneChoices = lanes.filter((l) => !forbidden.has(l))
    const lane = laneChoices[Math.floor(rand() * laneChoices.length)]
    prevLane = lane
    sequence.push({ item, lane })
  }
  return sequence
}

// Spoiler-free WhatsApp/X share copy for Daily Gaadiwala Aaya! Rush.
export function buildDailyKachraShareText({
  dateKey = '',
  cityName = 'India',
  sorted = 0,
  misses = 0,
  score = 0,
  origin = DEFAULT_SHARE_URL,
} = {}) {
  const safeSorted = Math.max(0, Math.round(Number(sorted) || 0))
  const safeMisses = Math.max(0, Math.round(Number(misses) || 0))
  const safeScore = Math.max(0, Math.round(Number(score) || 0))
  const cleanCity =
    String(cityName || 'India')
      .replace(/[\u0000-\u001F\u007F]/g, '')
      .trim()
      .slice(0, 32) || 'India'
  const cleanDate = String(dateKey || '').replace(/[^0-9-]/g, '').slice(0, 10)
  const cleanOrigin =
    String(origin || DEFAULT_SHARE_URL)
      .replace(/[\u0000-\u001F\u007F]/g, '')
      .trim() || DEFAULT_SHARE_URL
  const bar = `${'♻️'.repeat(Math.min(5, Math.floor(safeSorted / 2)))}${'⚠️'.repeat(Math.min(3, safeMisses))}`
  const header = `Gaadiwala Daily ${cleanDate} · ${cleanCity} ${safeSorted} sorted (${safeScore} pts)`
  const cta = `Play today's shift: ${cleanOrigin}`
  return [header, bar, cta].filter(Boolean).join('\n')
}

function getScopedDailyKachraKey(scope = 'guest') {
  return scope && scope !== 'guest'
    ? `${DAILY_KACHRA_KEY}:${scope}`
    : DAILY_KACHRA_KEY
}

export function loadDailyKachraResult(scope = 'guest', dateKey = '') {
  if (typeof localStorage === 'undefined' || !dateKey) return null
  try {
    const raw = localStorage.getItem(getScopedDailyKachraKey(scope))
    const parsed = raw ? JSON.parse(raw) : null
    if (!parsed || parsed.dateKey !== dateKey) return null
    return {
      dateKey: parsed.dateKey,
      sorted: Math.max(0, Math.round(Number(parsed.sorted) || 0)),
      misses: Math.max(0, Math.round(Number(parsed.misses) || 0)),
      score: Math.max(0, Math.round(Number(parsed.score) || 0)),
      completedAt: parsed.completedAt || '',
    }
  } catch {
    return null
  }
}

export function saveDailyKachraResult(scope = 'guest', dateKey = '', payload = null) {
  if (typeof localStorage === 'undefined' || !dateKey || !payload) return null
  const record = {
    dateKey,
    sorted: Math.max(0, Math.round(Number(payload.sorted) || 0)),
    misses: Math.max(0, Math.round(Number(payload.misses) || 0)),
    score: Math.max(0, Math.round(Number(payload.score) || 0)),
    completedAt: new Date().toISOString(),
  }
  try {
    localStorage.setItem(getScopedDailyKachraKey(scope), JSON.stringify(record))
  } catch {
    // Ignore storage quota errors.
  }
  return record
}

const ALLOWED_CHALLENGE_GAMES = new Set([
  'hub',
  'kalesh',
  'traffic',
  'landmark',
  'kachra',
  'nala',
  'dilemma',
])

// Safely parse ?city=<slug>&game=<modeId> friend challenge deep-links.
export function parseChallengeParams(search = '') {
  const params = new URLSearchParams(String(search || ''))
  const rawCity = (params.get('city') || '').trim().toLowerCase()
  const rawGame = (params.get('game') || '').trim().toLowerCase()
  const cityId =
    rawCity.length >= 2 && rawCity.length <= 40 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(rawCity)
      ? rawCity
      : ''
  const gameId = ALLOWED_CHALLENGE_GAMES.has(rawGame) ? rawGame : ''
  return { cityId, gameId }
}

// Build a clean shareable friend challenge URL (strictly http/https origin).
export function buildChallengeUrl(origin = DEFAULT_SHARE_URL, cityId = '', gameId = '') {
  let safeOrigin = DEFAULT_SHARE_URL.replace(/\/+$/, '')
  try {
    const parsed = new URL(String(origin || DEFAULT_SHARE_URL).replace(/[\u0000-\u001F\u007F]/g, ''))
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      safeOrigin = parsed.origin
    }
  } catch {
    // Fall back safely to DEFAULT_SHARE_URL.
  }
  const params = new URLSearchParams()
  const slug = String(cityId || '').trim().toLowerCase()
  const mode = String(gameId || '').trim().toLowerCase()
  if (slug.length >= 2 && slug.length <= 40 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    params.set('city', slug)
  }
  if (ALLOWED_CHALLENGE_GAMES.has(mode) && mode !== 'hub') params.set('game', mode)
  const qs = params.toString()
  return qs ? `${safeOrigin}/?${qs}` : safeOrigin
}

// Deterministic ISO-8601 Weekly City Cup cycle (Mon 00:00 -> next Mon 00:00 local).
export function getWeeklyCupInfo(now = new Date()) {
  const d = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date()
  const daysSinceMonday = (d.getDay() + 6) % 7
  const thursday = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate() - daysSinceMonday + 3))
  const isoYear = thursday.getUTCFullYear()
  const firstThursday = new Date(Date.UTC(isoYear, 0, 4))
  const firstDaySinceMon = (firstThursday.getUTCDay() + 6) % 7
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstDaySinceMon + 3)
  const weekNum = 1 + Math.round((thursday - firstThursday) / (7 * 86400000))
  const cupId = `${isoYear}-W${String(weekNum).padStart(2, '0')}`

  const nextMonday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - daysSinceMonday + 7)
  const msLeft = Math.max(0, nextMonday.getTime() - d.getTime())
  const totalMinutesLeft = Math.max(1, Math.ceil(msLeft / 60000))
  const daysLeft = Math.min(6, Math.floor(totalMinutesLeft / 1440))
  const hoursLeft = Math.floor((totalMinutesLeft % 1440) / 60)
  const minsLeft = totalMinutesLeft % 60
  const countdownLabel =
    daysLeft > 0 ? `${daysLeft}d ${hoursLeft}h` : hoursLeft > 0 ? `${hoursLeft}h` : `${minsLeft}m`
  return { cupId, weekNum, daysLeft, hoursLeft, countdownLabel }
}
