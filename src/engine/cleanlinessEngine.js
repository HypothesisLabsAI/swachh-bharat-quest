// Core game logic for Swachh Bharat Quest.
// Pure JavaScript functions (no React) so rules are easy to read and test.

export const STAT_LABELS = {
  cleanlinessScore: 'Cleanliness',
  wasteSegregationRate: 'Waste Segregation',
  waterConservationScore: 'Water Conservation',
  publicParticipation: 'Civic Sense',
}

// Route strategies for the 7 AM Kachra Gaadi morning dispatch quest.
export const KACHRA_GAADI_STRATEGIES = [
  {
    id: 'bell-van',
    label: 'Standard Bell Van',
    description: 'Classic neighborhood whistle route with zero extra cost.',
    costLakhs: 0,
    bonusCleanliness: 0,
    bonusSegregation: 0,
  },
  {
    id: 'ev-tipper',
    label: 'EV Twin-Bin Tipper',
    description: 'Quiet electric van with pre-labeled compartments for bonus segregation.',
    costLakhs: 25,
    bonusCleanliness: 2,
    bonusSegregation: 4,
  },
]

// Household waste items players sort during the 7 AM Kachra Gaadi quest.
export const KACHRA_GAADI_ITEMS = [
  { id: 'banana-peel', name: 'Banana Peels', icon: '🍌', bin: 'wet', tip: 'Fruit peels compost cleanly in Wet Waste.' },
  { id: 'milk-pouch', name: 'Rinsed Milk Pouch', icon: '🥛', bin: 'dry', tip: 'Clean plastic pouches are recyclable Dry Waste.' },
  { id: 'old-battery', name: 'Used AA Battery', icon: '🔋', bin: 'hazardous', tip: 'Batteries contain toxic metals — keep in Hazardous.' },
  { id: 'tea-leaves', name: 'Used Tea Leaves', icon: '🍵', bin: 'wet', tip: 'Tea leaves are organic Wet Waste great for gardens.' },
  { id: 'cardboard-box', name: 'Flattened Cardboard', icon: '📦', bin: 'dry', tip: 'Clean paper and cardboard belong in Dry Waste.' },
  { id: 'expired-meds', name: 'Expired Medicine', icon: '💊', bin: 'hazardous', tip: 'Medicines contaminate soil/water — use Hazardous.' },
  { id: 'veg-scraps', name: 'Vegetable Scraps', icon: '🥕', bin: 'wet', tip: 'Kitchen scraps turn into rich compost in Wet Waste.' },
  { id: 'broken-glass', name: 'Broken Glass Bottle', icon: '🫙', bin: 'hazardous', tip: 'Wrap sharp glass safely for Hazardous collection.' },
]

// Tactical data for the Pre-Monsoon Nala Blitz quest.
export const NALA_CLEAR_THRESHOLD = 40
export const NALA_MAX_SHIFTS = 4

export const NALA_BLITZ_DRAINS = [
  { id: 'bazaar-nala', name: 'Main Bazaar Nala', debris: 'Plastic + Litter', blockage: 90 },
  { id: 'station-underpass', name: 'Station Underpass', debris: 'Heavy Silt', blockage: 75 },
  { id: 'hospital-culvert', name: 'Hospital Culvert', debris: 'Construction Rubble', blockage: 60 },
  { id: 'lake-channel', name: 'Lake Overflow Channel', debris: 'Mixed Debris', blockage: 55 },
]

export const NALA_BLITZ_ACTIONS = [
  {
    id: 'manual-crew',
    label: 'Manual Crew',
    icon: '🧹',
    description: 'Clears 30% blockage. Best for Medium-risk drains.',
    costLakhs: 0,
    clearAmount: 30,
    waterBonus: 0,
  },
  {
    id: 'mesh-guard',
    label: 'Mesh Screen Guard',
    icon: '🛡️',
    description: 'Clears 35% + blocks future plastic (+2 Water bonus).',
    costLakhs: 15,
    clearAmount: 35,
    waterBonus: 2,
  },
  {
    id: 'suction-desilter',
    label: 'Suction Desilter',
    icon: '🚛',
    description: 'Heavy machine clears 55%. Best for Critical drains.',
    costLakhs: 20,
    clearAmount: 55,
    waterBonus: 0,
  },
]

// Keep every score safely between 0 and 100.
export function clampScore(value) {
  return Math.max(0, Math.min(100, Math.round(value)))
}

// Helper to apply a stat-effects object + budget cost immutably.
function applyEffects(city, costLakhs, effects, decisionMeta) {
  const nextStats = {
    ...city.stats,
    budgetLakhs: Math.max(0, city.stats.budgetLakhs - costLakhs),
  }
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
      costLakhs,
      deltas: actualDeltas,
    },
  }
}

// Turn the static city JSON array into mutable game state keyed by city id.
export function createInitialCityStates(cities) {
  const stateById = {}

  for (const city of cities) {
    stateById[city.id] = resetCityState(city)
  }

  return stateById
}

// Check whether the city has enough municipal budget for a choice.
export function canAffordChoice(stats, choice) {
  const cost = choice?.costLakhs ?? 0
  return stats.budgetLakhs >= cost
}

// Return the next unresolved Ward Panchayat Dilemma for a city (or null).
export function getNextDilemma(city) {
  if (!city?.dilemmas?.length) return null
  return (
    city.dilemmas.find(
      (dilemma) => !city.completedDilemmaIds?.includes(dilemma.id),
    ) || null
  )
}

// Apply a player's dilemma choice and return a brand-new updated city object.
export function applyDilemmaChoice(city, dilemma, choice) {
  if (!canAffordChoice(city.stats, choice)) {
    return city
  }

  const cost = choice.costLakhs ?? 0
  const { nextStats, lastDecision } = applyEffects(city, cost, choice.effects, {
    type: 'dilemma',
    dilemmaId: dilemma.id,
    dilemmaTitle: dilemma.title,
    choiceLabel: choice.label,
    outcome: choice.outcome,
  })

  return {
    ...city,
    stats: nextStats,
    completedDilemmaIds: city.completedDilemmaIds.includes(dilemma.id)
      ? city.completedDilemmaIds
      : [...city.completedDilemmaIds, dilemma.id],
    lastDecision,
  }
}

// Check whether a city can restore its Swachhata Landmark right now.
export function getLandmarkStatus(city) {
  const landmark = city?.landmark
  if (!landmark) {
    return { canRestore: false, reason: 'No landmark configured for this city.' }
  }
  if (city.landmarkRestored) {
    return { canRestore: false, reason: 'Already restored!' }
  }
  if (city.stats.cleanlinessScore < landmark.minCleanliness) {
    const gap = landmark.minCleanliness - city.stats.cleanlinessScore
    return {
      canRestore: false,
      reason: `Needs Cleanliness ${landmark.minCleanliness}/100 (${gap} more to unlock).`,
    }
  }
  if (city.stats.budgetLakhs < landmark.costLakhs) {
    return {
      canRestore: false,
      reason: `Needs ₹${landmark.costLakhs}L municipal budget.`,
    }
  }
  return { canRestore: true, reason: '' }
}

// Restore the city's Swachhata Landmark and apply its rewards.
export function restoreLandmark(city) {
  const status = getLandmarkStatus(city)
  if (!status.canRestore) return city

  const landmark = city.landmark
  const { nextStats, lastDecision } = applyEffects(
    city,
    landmark.costLakhs,
    landmark.effects,
    {
      type: 'landmark',
      dilemmaTitle: `Restored: ${landmark.name}`,
      choiceLabel: landmark.name,
      outcome: `${landmark.name} is now a model Swachhata landmark inspiring citizens across ${city.name}!`,
    },
  )

  return {
    ...city,
    stats: nextStats,
    landmarkRestored: true,
    lastDecision,
  }
}

// Score a completed 7 AM Kachra Gaadi quest and apply rewards to the city.
export function applyKachraGaadiResult(
  city,
  { strategyId = 'bell-van', correctCount = 0, totalItems = 4 },
) {
  const strategy =
    KACHRA_GAADI_STRATEGIES.find((s) => s.id === strategyId) ||
    KACHRA_GAADI_STRATEGIES[0]

  if (city.stats.budgetLakhs < strategy.costLakhs) {
    return city
  }

  let baseEffects
  let outcome

  if (correctCount === totalItems) {
    baseEffects = {
      cleanlinessScore: 6 + strategy.bonusCleanliness,
      wasteSegregationRate: 10 + strategy.bonusSegregation,
      publicParticipation: 5,
    }
    outcome = `Spotless morning round! All ${totalItems} household bags reached the right bin on time.`
  } else if (correctCount >= 2) {
    baseEffects = {
      cleanlinessScore: 3 + strategy.bonusCleanliness,
      wasteSegregationRate: 5 + strategy.bonusSegregation,
      publicParticipation: 2,
    }
    outcome = `Good morning dispatch (${correctCount}/${totalItems} sorted correctly). A few wards need clearer bin labels.`
  } else {
    baseEffects = {
      cleanlinessScore: 1,
      wasteSegregationRate: 1,
    }
    outcome = `Mixed waste slowed the round (${correctCount}/${totalItems} sorted correctly). Replay to boost segregation!`
  }

  const { nextStats, lastDecision } = applyEffects(
    city,
    strategy.costLakhs,
    baseEffects,
    {
      type: 'kachra-gaadi',
      dilemmaTitle: '7 AM Kachra Gaadi Round',
      choiceLabel: `${strategy.label} (${correctCount}/${totalItems} sorted)`,
      outcome,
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

// Score a completed Pre-Monsoon Nala Blitz tactical quest.
export function applyNalaBlitzResult(
  city,
  { clearedCount = 0, totalDrains = 4, spentLakhs = 0, waterBonus = 0 },
) {
  const safeCost = Math.min(city.stats.budgetLakhs, Math.max(0, spentLakhs))

  let baseEffects
  let outcome

  if (clearedCount === totalDrains) {
    baseEffects = {
      cleanlinessScore: 7,
      waterConservationScore: 12 + waterBonus,
      publicParticipation: 5,
    }
    outcome = `Cloudburst survived with ZERO waterlogging! All ${totalDrains} storm drains flowed freely.`
  } else if (clearedCount >= 3) {
    baseEffects = {
      cleanlinessScore: 4,
      waterConservationScore: 8 + waterBonus,
      publicParticipation: 2,
    }
    outcome = `${clearedCount}/${totalDrains} drains cleared before the rain. Only minor puddles slowed traffic.`
  } else if (clearedCount >= 2) {
    baseEffects = {
      cleanlinessScore: 2,
      waterConservationScore: 4 + waterBonus,
    }
    outcome = `${clearedCount}/${totalDrains} drains cleared. Heavy waterlogging hit the un-desilted wards.`
  } else {
    baseEffects = {
      cleanlinessScore: 1,
      waterConservationScore: 2 + waterBonus,
    }
    outcome = `Only ${clearedCount}/${totalDrains} drains cleared. Use the Suction Desilter on Critical drains first!`
  }

  const { nextStats, lastDecision } = applyEffects(city, safeCost, baseEffects, {
    type: 'nala-blitz',
    dilemmaTitle: 'Pre-Monsoon Nala Blitz',
    choiceLabel: `${clearedCount}/${totalDrains} drains cleared (₹${safeCost}L spent)`,
    outcome,
  })

  return {
    ...city,
    stats: nextStats,
    nalaBlitzCompleted: true,
    nalaBlitzBestCleared: Math.max(city.nalaBlitzBestCleared || 0, clearedCount),
    lastDecision,
  }
}

// Build display-friendly delta items for badges in the UI.
export function formatEffectList(effects = {}) {
  return Object.entries(effects)
    .filter(([, value]) => typeof value === 'number' && value !== 0)
    .map(([key, value]) => ({
      key,
      label: STAT_LABELS[key] || key,
      value,
      text: value > 0 ? `+${value}` : `${value}`,
    }))
}

// Reset a single city back to its original JSON stats and quests.
export function resetCityState(originalCity) {
  return {
    ...originalCity,
    stats: { ...originalCity.stats },
    completedDilemmaIds: [],
    landmarkRestored: false,
    kachraGaadiCompleted: false,
    kachraGaadiBestScore: 0,
    nalaBlitzCompleted: false,
    nalaBlitzBestCleared: 0,
    lastDecision: null,
  }
}
