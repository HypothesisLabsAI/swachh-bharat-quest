// 50-Level Hard Progression Engine, 6 Swachh Survekshan Zones, and Dirt Hurdles.
// Pure JavaScript (no React) so all math is transparent and testable.

export const MAX_CITY_LEVEL = 50

// 5 Rank Tiers across 50 levels (10 levels per tier).
export const LEVEL_TIERS = [
  { min: 1, max: 10, label: 'Starter Ward', color: '#DC2626', bgClass: 'bg-red-100', textClass: 'text-red-700', barClass: 'bg-red-600' },
  { min: 11, max: 20, label: 'Awakening Ward', color: '#EA580C', bgClass: 'bg-orange-100', textClass: 'text-orange-700', barClass: 'bg-orange-600' },
  { min: 21, max: 30, label: 'Rising Hub', color: '#E07A16', bgClass: 'bg-saffron/20', textClass: 'text-saffron-deep', barClass: 'bg-saffron-deep' },
  { min: 31, max: 40, label: 'Green Champion', color: '#0F8A4D', bgClass: 'bg-emerald-soft/15', textClass: 'text-emerald-soft', barClass: 'bg-emerald-soft' },
  { min: 41, max: 50, label: 'Swachh Legend', color: '#046A38', bgClass: 'bg-emerald-india/10', textClass: 'text-emerald-india', barClass: 'bg-emerald-india' },
]

// 6 distinct areas inside every city space, mapped to real Swachh Survekshan indicators.
export const CITY_ZONES = [
  {
    id: 'bazaar',
    name: 'Bazaar & Market',
    icon: '🛒',
    indicator: 'Visible Cleanliness & Plastic Ban',
    gameLabel: 'Galli Race 3D',
    targetTab: 'kalesh',
  },
  {
    id: 'colony',
    name: 'Residential Colony',
    icon: '🏘️',
    indicator: 'Source Segregation & Door-to-Door',
    gameLabel: 'Gaadiwala Aaya!',
    targetTab: 'kachra',
  },
  {
    id: 'nala',
    name: 'Drains & Riverfront',
    icon: '🌊',
    indicator: 'Water Plus & Mechanized Desludging',
    gameLabel: 'Nala Safai Rush',
    targetTab: 'nala',
  },
  {
    id: 'landmark',
    name: 'Heritage Landmark',
    icon: '🏛️',
    indicator: 'Tourist Cleanliness & Legacy Waste',
    gameLabel: 'Chappal & Challan',
    targetTab: 'landmark',
  },
  {
    id: 'ward',
    name: 'Municipal & School Hub',
    icon: '🏫',
    indicator: 'Safaimitra Welfare & Behaviour',
    gameLabel: 'Swachh Tamasha',
    targetTab: 'dilemma',
  },
  {
    id: 'traffic',
    name: 'Traffic Junction',
    icon: '🚦',
    indicator: 'Transit Hub & Civic Discipline',
    gameLabel: 'Batti Tod Mat',
    targetTab: 'traffic',
  },
]

// Dynamic dirt & garbage hurdles that keep the city challenging!
export const DIRT_HURDLE_TEMPLATES = [
  {
    id: 'monsoon-surge',
    zoneId: 'nala',
    icon: '🌧️',
    title: 'Monsoon Surge!',
    description: 'Flash rain flushed plastic into storm drains. Clear the Nala Safai Rush zone!',
    dropAmount: 28,
  },
  {
    id: 'festival-litter',
    zoneId: 'bazaar',
    icon: '🎉',
    title: 'Festival Eve Litter Spike!',
    description: 'Market crowds left wrappers & garlands across the Bazaar. Run Galli Race 3D!',
    dropAmount: 26,
  },
  {
    id: 'midnight-dumper',
    zoneId: 'colony',
    icon: '🚚',
    title: 'Midnight Illegal Dumper!',
    description: 'A black-spot pile appeared in the colony. Play Gaadiwala Aaya!',
    dropAmount: 25,
  },
  {
    id: 'tourist-surge',
    zoneId: 'landmark',
    icon: '📸',
    title: 'Weekend Crowd Trash!',
    description: 'Heavy tourist footfall littered the landmark square. Clean & maintain!',
    dropAmount: 22,
  },
  {
    id: 'rush-hour-chaos',
    zoneId: 'traffic',
    icon: '🚦',
    title: 'Rush-Hour Litter & Signal Chaos!',
    description: 'Window-litterers & red-light jumpers dirtied the junction. Play Batti Tod Mat!',
    dropAmount: 24,
  },
  {
    id: 'dumpsite-flare',
    zoneId: 'ward',
    icon: '🔥',
    title: 'Legacy Waste Flare-Up!',
    description: 'Unsegregated overflow triggered citizen complaints at the Municipal Hub!',
    dropAmount: 20,
  },
]

// Tuned exponential XP curve:
// L1->2: 85 XP (snappy 1st game) | L5: ~470 XP | L10: ~1,660 XP | L50: ~42,000 XP (hard mastery, zero 400-game burnout!)
export function getXpForNextLevel(level) {
  if (level >= MAX_CITY_LEVEL) return 0
  return Math.round(65 + level * 18 + Math.pow(level, 1.72) * 1.5)
}

export function getCumulativeXpForLevel(targetLevel = 1) {
  const safe = Math.max(1, Math.min(MAX_CITY_LEVEL, Math.floor(targetLevel)))
  let sum = 0
  for (let lvl = 1; lvl < safe; lvl++) {
    sum += getXpForNextLevel(lvl)
  }
  return sum
}

export function getTierForLevel(level) {
  const safe = Math.max(1, Math.min(MAX_CITY_LEVEL, level))
  return LEVEL_TIERS.find((t) => safe >= t.min && safe <= t.max) || LEVEL_TIERS[0]
}

// Compute current level (1–50), progress %, and tier from cumulative city XP.
export function getLevelProgressFromXp(totalXp = 0) {
  let level = 1
  let remaining = Math.max(0, Math.floor(totalXp))

  while (level < MAX_CITY_LEVEL) {
    const needed = getXpForNextLevel(level)
    if (remaining < needed) {
      const tier = getTierForLevel(level)
      return {
        level,
        tier,
        xpIntoLevel: remaining,
        xpForNextLevel: needed,
        progressPct: Math.min(100, Math.round((remaining / needed) * 100)),
        isMaxLevel: false,
      }
    }
    remaining -= needed
    level += 1
  }

  return {
    level: MAX_CITY_LEVEL,
    tier: LEVEL_TIERS[LEVEL_TIERS.length - 1],
    xpIntoLevel: 0,
    xpForNextLevel: 0,
    progressPct: 100,
    isMaxLevel: true,
  }
}

// Smooth starter XP curve so every city keeps its distinct head start in Starter Ward.
export function getStarterXpForScore(cleanlinessScore = 50) {
  const normalized = Math.max(0, Math.min(100, cleanlinessScore))
  if (normalized <= 35) return 0
  return Math.round(Math.pow(normalized / 10, 1.55) * 28)
}

// Initialize 6 zones with slight deterministic variation from the city's starter score.
export function createInitialZones(baseScore = 55) {
  const zones = {}
  const offsets = { bazaar: -6, colony: 0, nala: -10, landmark: 4, ward: 2, traffic: -8 }

  for (const zone of CITY_ZONES) {
    const startVal = Math.max(15, Math.min(95, Math.round(baseScore + (offsets[zone.id] || 0))))
    zones[zone.id] = startVal
  }
  return zones
}

// Average zone cleanliness (reflects how clean the whole city space currently is!).
export function getAverageZoneCleanliness(zones = {}) {
  const values = Object.values(zones)
  if (!values.length) return 50
  const sum = values.reduce((acc, v) => acc + v, 0)
  return Math.round(sum / values.length)
}

// Clean one zone & optionally clear its active dirt hurdle.
export function applyZoneCleanup(city, zoneId, cleanAmount = 22) {
  const prevZones = city.zones || createInitialZones(city.stats?.cleanlinessScore ?? 55)
  const before = prevZones[zoneId] ?? 50
  const after = Math.min(100, before + cleanAmount)
  const nextZones = { ...prevZones, [zoneId]: after }
  const nextHurdles = (city.activeHurdles || []).filter((h) => h.zoneId !== zoneId)
  const avgClean = getAverageZoneCleanliness(nextZones)

  return {
    ...city,
    zones: nextZones,
    activeHurdles: nextHurdles,
    stats: {
      ...city.stats,
      cleanlinessScore: Math.max(city.stats.cleanlinessScore, avgClean),
    },
  }
}

// Add XP to a city and recalculate its 50-level progression.
export function addCityXp(city, xpAmount = 0) {
  const prevXp = city.totalXp ?? getStarterXpForScore(city.stats?.cleanlinessScore ?? 50)
  const nextXp = Math.max(0, prevXp + Math.round(xpAmount))
  const prevProg = getLevelProgressFromXp(prevXp)
  const nextProg = getLevelProgressFromXp(nextXp)

  return {
    city: {
      ...city,
      totalXp: nextXp,
      level: nextProg.level,
    },
    leveledUp: nextProg.level > prevProg.level,
    newLevel: nextProg.level,
    prevLevel: prevProg.level,
  }
}

// Spawn a dynamic dirt hurdle in one zone so the city always challenges the player.
export function spawnDirtHurdle(city) {
  const prevZones = city.zones || createInitialZones(city.stats?.cleanlinessScore ?? 55)
  const activeZoneIds = new Set((city.activeHurdles || []).map((h) => h.zoneId))
  const candidates = DIRT_HURDLE_TEMPLATES.filter((t) => !activeZoneIds.has(t.zoneId))
  const pool = candidates.length > 0 ? candidates : DIRT_HURDLE_TEMPLATES
  const template = pool[Math.floor(Math.random() * pool.length)]

  const nextVal = Math.max(10, (prevZones[template.zoneId] ?? 50) - template.dropAmount)
  const nextZones = { ...prevZones, [template.zoneId]: nextVal }
  const hurdle = {
    ...template,
    instanceId: `${template.id}-${Date.now()}`,
    createdAt: Date.now(),
  }

  return {
    city: {
      ...city,
      zones: nextZones,
      activeHurdles: [
        ...(city.activeHurdles || []).filter((h) => h.zoneId !== template.zoneId),
        hurdle,
      ],
      stats: {
        ...city.stats,
        cleanlinessScore: Math.max(15, city.stats.cleanlinessScore - 4),
      },
    },
    hurdle,
  }
}

// --- Daily Swachh Streak & 3-Goal Checklist (pure JS, localStorage-persisted per account) ---
const DAILY_STREAK_KEY = 'swachh-bharat-quest-daily-v1'
export const DAILY_BONUS_XP = 150

export function getLocalDateKey(now = new Date()) {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function getYesterdayKey(now = new Date()) {
  const prev = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  return getLocalDateKey(prev)
}

function getScopedDailyKey(scope = 'guest') {
  return scope && scope !== 'guest' ? `${DAILY_STREAK_KEY}:${scope}` : DAILY_STREAK_KEY
}

export function createEmptyDailyState(todayKey = getLocalDateKey()) {
  return {
    dateKey: todayKey,
    lastCompletedDate: '',
    streakDays: 0,
    gamesToday: 0,
    distinctModes: [],
    perfectOrHurdle: false,
    bonusClaimedToday: false,
  }
}

export function loadDailyStreak(scope = 'guest', now = new Date()) {
  const today = getLocalDateKey(now)
  const yesterday = getYesterdayKey(now)
  if (typeof localStorage === 'undefined') return createEmptyDailyState(today)
  try {
    const raw = localStorage.getItem(getScopedDailyKey(scope))
    const parsed = raw ? JSON.parse(raw) : null
    if (!parsed || typeof parsed !== 'object') return createEmptyDailyState(today)

    const streakAlive =
      parsed.lastCompletedDate === today || parsed.lastCompletedDate === yesterday
    const baseStreak = streakAlive ? Math.max(0, Number(parsed.streakDays) || 0) : 0

    if (parsed.dateKey === today) {
      return {
        dateKey: today,
        lastCompletedDate: parsed.lastCompletedDate || '',
        streakDays: baseStreak,
        gamesToday: Math.max(0, Number(parsed.gamesToday) || 0),
        distinctModes: Array.isArray(parsed.distinctModes) ? parsed.distinctModes : [],
        perfectOrHurdle: Boolean(parsed.perfectOrHurdle),
        bonusClaimedToday: Boolean(parsed.bonusClaimedToday),
      }
    }

    return {
      dateKey: today,
      lastCompletedDate: parsed.lastCompletedDate || '',
      streakDays: baseStreak,
      gamesToday: 0,
      distinctModes: [],
      perfectOrHurdle: false,
      bonusClaimedToday: false,
    }
  } catch {
    return createEmptyDailyState(today)
  }
}

export function saveDailyStreak(state, scope = 'guest') {
  if (typeof localStorage === 'undefined' || !state) return
  try {
    localStorage.setItem(getScopedDailyKey(scope), JSON.stringify(state))
  } catch {
    // Ignore storage limits.
  }
}

export function getDailyChecklistStatus(state) {
  const s = state || createEmptyDailyState()
  const goals = [
    { id: 'play-3', label: '3 Cleanups', done: s.gamesToday >= 3, progress: `${Math.min(3, s.gamesToday)}/3` },
    { id: 'variety-2', label: '2 Zones', done: (s.distinctModes?.length || 0) >= 2, progress: `${Math.min(2, s.distinctModes?.length || 0)}/2` },
    { id: 'skill', label: 'Win / Hurdle', done: Boolean(s.perfectOrHurdle), progress: s.perfectOrHurdle ? '1/1' : '0/1' },
  ]
  const completedCount = goals.filter((g) => g.done).length
  return { goals, completedCount, allDone: completedCount === 3 }
}

export function recordDailyMissionProgress(currentState, { missionType, isPerfect = false, clearedHurdle = false }, now = new Date()) {
  const today = getLocalDateKey(now)
  const yesterday = getYesterdayKey(now)
  const prev = currentState?.dateKey === today
    ? currentState
    : {
        ...createEmptyDailyState(today),
        lastCompletedDate: currentState?.lastCompletedDate || '',
        streakDays:
          currentState?.lastCompletedDate === today || currentState?.lastCompletedDate === yesterday
            ? currentState?.streakDays || 0
            : 0,
      }

  const nextModes = missionType && !prev.distinctModes.includes(missionType)
    ? [...prev.distinctModes, missionType]
    : prev.distinctModes

  const nextGames = prev.gamesToday + 1
  const nextSkill = prev.perfectOrHurdle || Boolean(isPerfect) || Boolean(clearedHurdle)
  const wasActiveToday = prev.lastCompletedDate === today

  const nextStreak = wasActiveToday
    ? Math.max(1, prev.streakDays)
    : prev.lastCompletedDate === yesterday
      ? prev.streakDays + 1
      : 1

  const nextState = {
    dateKey: today,
    lastCompletedDate: today,
    streakDays: nextStreak,
    gamesToday: nextGames,
    distinctModes: nextModes,
    perfectOrHurdle: nextSkill,
    bonusClaimedToday: prev.bonusClaimedToday,
  }

  const checklist = getDailyChecklistStatus(nextState)
  let bonusXpAwarded = 0
  if (checklist.allDone && !nextState.bonusClaimedToday) {
    nextState.bonusClaimedToday = true
    bonusXpAwarded = DAILY_BONUS_XP
  }

  return { state: nextState, bonusXpAwarded, checklist }
}
