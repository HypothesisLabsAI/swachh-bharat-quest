import {
  createInitialZones,
  getLevelProgressFromXp,
  getStarterXpForScore,
} from './progressionEngine.js'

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

export function createInitialCityStates(cities) {
  const stateById = {}
  for (const city of cities) {
    stateById[city.id] = resetCityState(city)
  }
  return stateById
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
  { correctCount = 0, totalItems = 6 },
) {
  if (correctCount <= 0) {
    return {
      ...city,
      lastDecision: {
        type: 'kachra-gaadi',
        dilemmaTitle: 'Gaadiwala Aaya!',
        outcome: '0 bags sorted right — try again to earn Wet/Dry/Hazardous XP!',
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
  { clearedCount = 0, totalDrains = 4, blasts = 0 },
) {
  if (clearedCount <= 0) {
    return {
      ...city,
      lastDecision: {
        type: 'nala-blitz',
        dilemmaTitle: 'Nala Safai Rush',
        outcome: '0 drains cleared below 40% — tap faster before the cloudburst hits!',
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

  if (gamesDone >= 4 && city.stats.cleanlinessScore >= 85) return 3
  if (gamesDone >= 2 || city.stats.cleanlinessScore >= 85) return 2
  if (gamesDone >= 1) return 1
  return 0
}

export function getMayorRank(totalStars) {
  if (totalStars >= 20) return { title: 'Swachh Bharat Legend', icon: '👑' }
  if (totalStars >= 13) return { title: 'State Swachh Hero', icon: '🏆' }
  if (totalStars >= 7) return { title: 'City Commissioner', icon: '🎖️' }
  if (totalStars >= 3) return { title: 'Ward Captain', icon: '⭐' }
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
