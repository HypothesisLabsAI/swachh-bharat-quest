// Deterministic date-seeded Daily Challenge helpers & spoiler-free emoji share grid.
// Plain JavaScript (zero external deps, zero PII).

const DAILY_TAMASHA_KEY = 'swachh-bharat-quest-daily-tamasha-v1'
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
