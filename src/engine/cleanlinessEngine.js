import {
  createInitialZones,
  getCumulativeXpForLevel,
  getLevelProgressFromXp,
  getStarterXpForScore,
} from './progressionEngine.js'

const CITY_STATES_STORAGE_KEY = 'swachh-bharat-quest-city-states-v1'

function getScopedCityStatesKey(scope = 'guest') {
  return scope && scope !== 'guest'
    ? `${CITY_STATES_STORAGE_KEY}:${scope}`
    : CITY_STATES_STORAGE_KEY
}

// Pure JavaScript game scoring & progression engine (no React, NO budgets!).

export const KACHRA_GAADI_ITEMS = [
  { id: 'banana-peel', name: 'Banana Peels', icon: '🍌', bin: 'wet', tip: 'Fruit peels compost cleanly in Wet Waste.' },
  { id: 'milk-pouch', name: 'Rinsed Milk Pouch', icon: '🥛', bin: 'dry', tip: 'Clean plastic pouches are recyclable Dry Waste.' },
  { id: 'old-battery', name: 'Used AA Battery', icon: '🔋', bin: 'hazardous', tip: 'Batteries contain toxic metals — use Hazardous.' },
  { id: 'tea-leaves', name: 'Used Tea Leaves', icon: '🍵', bin: 'wet', tip: 'Tea leaves are organic Wet Waste great for gardens.' },
  { id: 'cardboard-box', name: 'Flattened Cardboard', icon: '📦', bin: 'dry', tip: 'Clean paper and cardboard belong in Dry Waste.' },
  { id: 'expired-meds', name: 'Expired Medicine', icon: '💊', bin: 'hazardous', tip: 'Medicines contaminate water — use Hazardous.' },
  { id: 'veg-scraps', name: 'Vegetable Scraps', icon: '🥕', bin: 'wet', tip: 'Kitchen scraps turn into rich compost in Wet Waste.' },
  { id: 'broken-glass', name: 'Broken Glass Bottle', icon: '🫙', bin: 'hazardous', tip: 'Wrap sharp glass safely for Hazardous collection.' },
  { id: 'leftover-dal', name: 'Leftover Food', icon: '🍛', bin: 'wet', tip: 'Cooked kitchen leftovers go in Wet Waste for biogas/compost.' },
  { id: 'coconut-shell', name: 'Tender Coconut', icon: '🥥', bin: 'wet', tip: 'Organic coconut shells break down in Wet Waste composting.' },
  { id: 'temple-flowers', name: 'Used Flowers', icon: '🌼', bin: 'wet', tip: 'Puja flowers turn into organic incense & compost in Wet Waste.' },
  { id: 'newspaper-stack', name: 'Old Newspapers', icon: '📰', bin: 'dry', tip: 'Dry raddi paper & magazines recycle cleanly in Dry Waste.' },
  { id: 'soda-can', name: 'Crushed Soda Can', icon: '🥫', bin: 'dry', tip: 'Rinsed metal cans & tins go straight to Dry Waste recycling.' },
  { id: 'plastic-bottle', name: 'Crushed PET Bottle', icon: '🧴', bin: 'dry', tip: 'Empty plastic bottles recycle cleanly in Dry Waste.' },
  { id: 'ewaste-charger', name: 'Broken Charger', icon: '🔌', bin: 'hazardous', tip: 'E-waste wires & chargers belong in Domestic Hazardous.' },
  { id: 'paint-spray', name: 'Empty Spray Can', icon: '🧯', bin: 'hazardous', tip: 'Chemical & aerosol cans must go in Hazardous waste.' },
]

export const NALA_CLEAR_THRESHOLD = 40

export const NALA_BLITZ_DRAINS = [
  { id: 'bazaar-nala', name: 'Main Bazaar Nala', debris: 'Plastic + Litter', blockage: 90 },
  { id: 'station-underpass', name: 'Station Underpass', debris: 'Heavy Silt', blockage: 75 },
  { id: 'hospital-culvert', name: 'Hospital Culvert', debris: 'Construction Rubble', blockage: 60 },
  { id: 'lake-channel', name: 'Lake Overflow Channel', debris: 'Mixed Debris', blockage: 55 },
]

export function clampScore(value) {
  return Math.max(0, Math.min(100, Math.round(value)))
}

function applyEffects(city, effects, decisionMeta) {
  const nextStats = { ...city.stats }
  const actualDeltas = {}

  for (const [statKey, rawDelta] of Object.entries(effects || {})) {
    if (typeof nextStats[statKey] !== 'number') continue
    const before = nextStats[statKey]
    const after = clampScore(before + rawDelta)
    nextStats[statKey] = after
    actualDeltas[statKey] = after - before
  }

  return {
    nextStats,
    lastDecision: {
      ...decisionMeta,
      deltas: actualDeltas,
    },
  }
}

export function createInitialCityStates(cities, scope = 'guest') {
  const savedMap = loadSavedCityStates(scope)
  const stateById = {}
  for (const city of cities) {
    const base = resetCityState(city)
    const saved = savedMap[city.id]
    if (saved) {
      const mergedXp = Math.max(base.totalXp, saved.totalXp || 0)
      stateById[city.id] = {
        ...base,
        ...saved,
        stats: { ...base.stats, ...(saved.stats || {}) },
        zones: { ...base.zones, ...(saved.zones || {}) },
        activeHurdles: Array.isArray(saved.activeHurdles) ? saved.activeHurdles : [],
        totalXp: mergedXp,
        level: getLevelProgressFromXp(mergedXp).level,
      }
    } else {
      stateById[city.id] = base
    }
  }
  return stateById
}

export function loadSavedCityStates(scope = 'guest') {
  if (typeof localStorage === 'undefined') return {}
  try {
    const raw = localStorage.getItem(getScopedCityStatesKey(scope))
    const parsed = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function saveCityStates(stateById = {}, scope = 'guest') {
  if (typeof localStorage === 'undefined') return
  try {
    const compact = {}
    for (const [id, c] of Object.entries(stateById)) {
      if (!c) continue
      compact[id] = {
        stats: c.stats,
        totalXp: c.totalXp,
        level: c.level,
        zones: c.zones,
        activeHurdles: c.activeHurdles || [],
        landmarkRestored: Boolean(c.landmarkRestored),
        kachraGaadiCompleted: Boolean(c.kachraGaadiCompleted),
        kachraGaadiBestScore: c.kachraGaadiBestScore || 0,
        nalaBlitzCompleted: Boolean(c.nalaBlitzCompleted),
        nalaBlitzBestCleared: c.nalaBlitzBestCleared || 0,
        kaleshCompleted: Boolean(c.kaleshCompleted),
        kaleshBestScore: c.kaleshBestScore || 0,
        kaleshWins: c.kaleshWins || 0,
        trafficCompleted: Boolean(c.trafficCompleted),
        trafficBestScore: c.trafficBestScore || 0,
        defenseCompleted: Boolean(c.defenseCompleted),
        defenseBestScore: c.defenseBestScore || 0,
        civicCompleted: Boolean(c.civicCompleted),
        civicBestScore: c.civicBestScore || 0,
      }
    }
    localStorage.setItem(getScopedCityStatesKey(scope), JSON.stringify(compact))
  } catch {
    // Ignore storage quota limits.
  }
}

export function clearSavedCityStates(scope = 'guest') {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.removeItem(getScopedCityStatesKey(scope))
  } catch {
    // Ignore storage errors.
  }
}

// Hydrate cityStates upward from authoritative leaderboard entries (prevents reload regression).
export function hydrateCityStatesFromLeaderboard(prevStates = {}, entries = {}) {
  let changed = false
  const next = { ...prevStates }
  for (const [cityId, entry] of Object.entries(entries || {})) {
    const cur = next[cityId]
    if (!cur || !entry) continue
    const targetLevel = Math.max(cur.level || 1, entry.level || 1)
    const targetClean = Math.max(cur.stats?.cleanlinessScore || 0, entry.cleanlinessScore || 0)
    const minXpForTarget = getCumulativeXpForLevel(targetLevel)
    const nextXp = Math.max(cur.totalXp || 0, minXpForTarget)
    const resolvedLevel = getLevelProgressFromXp(nextXp).level

    if (resolvedLevel > (cur.level || 1) || targetClean > (cur.stats?.cleanlinessScore || 0) || nextXp > (cur.totalXp || 0)) {
      changed = true
      next[cityId] = {
        ...cur,
        totalXp: nextXp,
        level: resolvedLevel,
        stats: {
          ...cur.stats,
          cleanlinessScore: clampScore(targetClean),
        },
      }
    }
  }
  return changed ? next : prevStates
}

export function applyKaleshRaceResult(
  city,
  { wonRace = false, score = 0, bagsCollected = 0, challansLanded = 0, timeSeconds = 0 },
) {
  const earned = wonRace || score > 0 || bagsCollected > 0 || challansLanded > 0
  if (!earned) {
    return {
      ...city,
      lastDecision: {
        type: 'swachh-kalesh',
        dilemmaTitle: 'Galli Race 3D',
        outcome: 'No points scored yet — dodge traffic, grab bags, and try again!',
        deltas: {},
      },
    }
  }

  const { nextStats, lastDecision } = applyEffects(
    city,
    {
      cleanlinessScore: wonRace ? 7 : 3,
      wasteSegregationRate: Math.min(10, 2 + bagsCollected),
      publicParticipation: Math.min(8, (wonRace ? 4 : 1) + challansLanded * 2),
    },
    {
      type: 'swachh-kalesh',
      dilemmaTitle: 'Galli Race 3D',
      outcome: wonRace
        ? `1st Place in ${timeSeconds.toFixed(1)}s! Beat the litter-buggy with ${bagsCollected} bags & ${challansLanded} challans!`
        : `Finished in ${timeSeconds.toFixed(1)}s with ${bagsCollected} bags & ${challansLanded} challans.`,
    },
  )

  return {
    ...city,
    stats: nextStats,
    kaleshCompleted: true,
    kaleshBestScore: Math.max(city.kaleshBestScore || 0, score),
    kaleshWins: (city.kaleshWins || 0) + (wonRace ? 1 : 0),
    lastDecision,
  }
}

export function applyTrafficPatrolResult(
  city,
  { score = 0, challans = 0, violations = 0, reachedGoal = false },
) {
  const earned = score > 0 || challans > 0 || (reachedGoal && violations === 0)
  if (!earned) {
    return {
      ...city,
      lastDecision: {
        type: 'traffic-patrol',
        dilemmaTitle: 'Batti Tod Mat',
        outcome: 'No score yet — stop on RED and fine wrong-side scooters to earn XP!',
        deltas: {},
      },
    }
  }

  const cleanGain = Math.max(1, (reachedGoal ? 5 : 2) + Math.min(4, challans) - violations)
  const { nextStats, lastDecision } = applyEffects(
    city,
    {
      cleanlinessScore: cleanGain,
      publicParticipation: Math.max(-2, 4 + challans - violations * 2),
    },
    {
      type: 'traffic-patrol',
      dilemmaTitle: 'Batti Tod Mat',
      outcome: `Patrol finished! ${challans} challans issued, ${violations} red-light violations.`,
    },
  )

  return {
    ...city,
    stats: nextStats,
    trafficCompleted: true,
    trafficBestScore: Math.max(city.trafficBestScore || 0, score),
    lastDecision,
  }
}

export function applyLandmarkDefenseResult(
  city,
  { won = false, score = 0, blasted = 0 },
) {
  const earned = won || blasted > 0 || score > 0
  if (!earned) {
    return {
      ...city,
      lastDecision: {
        type: 'landmark',
        dilemmaTitle: 'Chappal & Challan',
        outcome: 'Zero litter-bugs blasted — landmark trashed! Tap incoming bugs to earn XP.',
        deltas: {},
      },
    }
  }

  const { nextStats, lastDecision } = applyEffects(
    city,
    {
      cleanlinessScore: won ? 8 : Math.min(5, Math.max(1, Math.floor(blasted / 2))),
      waterConservationScore: won ? 5 : 1,
      publicParticipation: won ? 6 : 2,
    },
    {
      type: 'landmark',
      dilemmaTitle: 'Chappal & Challan',
      outcome: won
        ? `Landmark protected! Blasted ${blasted} incoming litter-bugs.`
        : `Blasted ${blasted} litter-bugs before shields fell. Try again!`,
    },
  )

  return {
    ...city,
    stats: nextStats,
    landmarkRestored: city.landmarkRestored || won,
    defenseCompleted: true,
    defenseBestScore: Math.max(city.defenseBestScore || 0, score),
    lastDecision,
  }
}

export function applyKachraGaadiResult(
  city,
  { correctCount = 0, misses = 0, score = null, totalItems = 6 },
) {
  const effectiveScore = score === null ? correctCount * 30 : score
  if (correctCount <= 0 || effectiveScore <= 0) {
    return {
      ...city,
      lastDecision: {
        type: 'kachra-gaadi',
        dilemmaTitle: 'Gaadiwala Aaya!',
        outcome:
          misses > 0
            ? `Sorted ${correctCount} with ${misses} spills (0 pts) — steer across 1/2/3 to earn XP!`
            : '0 bags sorted right — try again to earn Wet/Dry/Hazardous XP!',
        deltas: {},
      },
    }
  }

  const { nextStats, lastDecision } = applyEffects(
    city,
    {
      cleanlinessScore: Math.max(1, correctCount),
      wasteSegregationRate: Math.max(2, correctCount * 2),
      publicParticipation: correctCount >= 4 ? 4 : 1,
    },
    {
      type: 'kachra-gaadi',
      dilemmaTitle: 'Gaadiwala Aaya!',
      outcome: `${correctCount}/${totalItems} bags sorted into the right bins!`,
    },
  )

  return {
    ...city,
    stats: nextStats,
    kachraGaadiCompleted: true,
    kachraGaadiBestScore: Math.max(city.kachraGaadiBestScore || 0, correctCount),
    lastDecision,
  }
}

export function applyNalaBlitzResult(
  city,
  { clearedCount = 0, totalDrains = 4, blasts = 0, streetFlooded = false },
) {
  if (streetFlooded || clearedCount <= 0) {
    return {
      ...city,
      lastDecision: {
        type: 'nala-blitz',
        dilemmaTitle: 'Nala Safai Rush',
        outcome: streetFlooded
          ? 'Street flooded! Prevent drains from overflowing at 95%+ next time!'
          : '0 drains cleared below 40% — tap faster before the cloudburst hits!',
        deltas: {},
      },
    }
  }

  const { nextStats, lastDecision } = applyEffects(
    city,
    {
      cleanlinessScore: Math.max(1, clearedCount * 2),
      waterConservationScore: Math.max(2, clearedCount * 3),
      publicParticipation: clearedCount >= 3 ? 4 : 1,
    },
    {
      type: 'nala-blitz',
      dilemmaTitle: 'Nala Safai Rush',
      outcome: `Cleared ${clearedCount}/${totalDrains} storm drains with ${blasts} suction blasts!`,
    },
  )

  return {
    ...city,
    stats: nextStats,
    nalaBlitzCompleted: true,
    nalaBlitzBestCleared: Math.max(city.nalaBlitzBestCleared || 0, clearedCount),
    lastDecision,
  }
}

export function applyCivicRapidFireResult(
  city,
  { correctCount = 0, total = 5 },
) {
  if (correctCount <= 0) {
    return {
      ...city,
      lastDecision: {
        type: 'civic-quiz',
        dilemmaTitle: 'Swachh Tamasha',
        outcome: '0 right answers — give it another shot to boost Civic Sense!',
        deltas: {},
      },
    }
  }

  const { nextStats, lastDecision } = applyEffects(
    city,
    {
      cleanlinessScore: Math.max(1, correctCount),
      publicParticipation: Math.max(2, correctCount * 2),
    },
    {
      type: 'civic-quiz',
      dilemmaTitle: 'Swachh Tamasha',
      outcome: `Answered ${correctCount}/${total} Swachh Survekshan scenarios right!`,
    },
  )

  return {
    ...city,
    stats: nextStats,
    civicCompleted: true,
    civicBestScore: Math.max(city.civicBestScore || 0, correctCount),
    lastDecision,
  }
}

export function resetCityState(originalCity) {
  const starterXp = getStarterXpForScore(originalCity.stats?.cleanlinessScore ?? 50)
  return {
    ...originalCity,
    stats: { ...originalCity.stats },
    landmarkRestored: false,
    kachraGaadiCompleted: false,
    kachraGaadiBestScore: 0,
    nalaBlitzCompleted: false,
    nalaBlitzBestCleared: 0,
    kaleshCompleted: false,
    kaleshBestScore: 0,
    kaleshWins: 0,
    trafficCompleted: false,
    trafficBestScore: 0,
    defenseCompleted: false,
    defenseBestScore: 0,
    civicCompleted: false,
    civicBestScore: 0,
    totalXp: starterXp,
    level: getLevelProgressFromXp(starterXp).level,
    zones: createInitialZones(originalCity.stats?.cleanlinessScore ?? 50),
    activeHurdles: [],
    lastDecision: null,
  }
}

export function getCityStars(city) {
  if (!city) return 0
  const gamesDone = [
    city.kaleshCompleted,
    city.trafficCompleted,
    city.defenseCompleted,
    city.kachraGaadiCompleted,
    city.nalaBlitzCompleted,
    city.civicCompleted,
  ].filter(Boolean).length

  if (gamesDone >= 5 && city.stats.cleanlinessScore >= 80) return 3
  if (gamesDone >= 3) return 2
  if (gamesDone >= 1) return 1
  return 0
}

// Supports both active-city level (unblocked for 1-city registered players!) & totalStars.
export function getMayorRank(input = 0) {
  const {
    level = 1,
    cityStars = 0,
    totalStars = typeof input === 'number' ? input : 0,
  } = typeof input === 'object' && input !== null ? input : {}

  if (level >= 41 || totalStars >= 20) return { title: 'Swachh Bharat Legend', icon: '👑' }
  if (level >= 31 || totalStars >= 13) return { title: 'State Swachh Hero', icon: '🏆' }
  if (level >= 21 || totalStars >= 7) return { title: 'City Commissioner', icon: '🎖️' }
  if (level >= 10 || cityStars >= 2 || totalStars >= 3) return { title: 'Ward Captain', icon: '⭐' }
  return { title: 'Galli Volunteer', icon: '🧹' }
}

const DESI_QUIPS = {
  dilemma: ['Aunty next door approves! 👏', 'Chai tapri crowd is impressed!', 'Swachh vibes unlocked! ✨'],
  landmark: ['Selfie spot defended! 📸', 'Pura mohalla proud hai!', 'Dhol bajao! Heritage shines! 🥁'],
  kachra: ['Gaadiwala rocked the ward! 🚛', 'Bin mastery level: Indore! 💚'],
  nala: ['Baarish aa jaye, we are ready! ☔', 'Zero waterlogging swagger!'],
  traffic: ['Traffic uncle salutes you! 🫡', 'Zero red-light jump energy!'],
  horn: ['HORN OK PLEASE! 📯', 'Cow moved 2 inches! 🐄', 'Auto uncle waved back! 🛺'],
}

export function getRandomDesiQuip(kind = 'dilemma') {
  const pool = DESI_QUIPS[kind] || DESI_QUIPS.dilemma
  return pool[Math.floor(Math.random() * pool.length)]
}

// Build dynamic Hinglish City-vs-City viral share copy (capped <= 240 chars for X/WhatsApp).
export function buildCityShareText({
  cityId = 'jaipur',
  cityName = 'India',
  level = 1,
  maxLevel = 50,
  cleanlinessScore = 0,
  userId = '',
  rankedCities = [],
} = {}) {
  const cleanName = String(cityName || 'India').replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 32) || 'India'
  const rankIdx = rankedCities.findIndex((c) => c.id === cityId)
  const rankTag = rankIdx >= 0 ? `#${rankIdx + 1}` : ''

  let rivalHook = 'Galli Race 3D & Chappal & Challan khel ke score tod ke dikhao!'
  if (rankIdx > 0) {
    const ahead = String(rankedCities[rankIdx - 1]?.name || '').replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 28)
    if (ahead) {
      rivalHook = `Agla target: #${rankIdx} ${ahead} — humse aage nikal ke dikhao!`
    }
  } else if (rankIdx === 0 && rankedCities[1]) {
    const runnerUp = String(rankedCities[1]?.name || '').replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 28)
    if (runnerUp) {
      rivalHook = `#1 pe kabza hai — ${runnerUp} wale pakad ke dikhao!`
    }
  }

  const cleanUser = String(userId || '').replace(/[^a-z0-9_]/gi, '').slice(0, 20)
  const intro = cleanUser
    ? `Main @${cleanUser} apne shehar ${cleanName}${rankTag ? ` (${rankTag})` : ''} ko L${level}/${maxLevel} (${cleanlinessScore}% Clean) pe le aaya`
    : `Mera Shehar ${cleanName}${rankTag ? ` (${rankTag})` : ''} hai L${level}/${maxLevel} (${cleanlinessScore}% Clean)`

  const full = `${intro} on Swachh Bharat Quest! 🇮🇳 ${rivalHook}`
  return full.length > 240 ? `${full.slice(0, 237)}...` : full
}
