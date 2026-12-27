// Core game logic for Swachh Bharat Quest.
// Pure JavaScript functions (no React) so rules are easy to read and test.

export const STAT_LABELS = {
  cleanlinessScore: 'Cleanliness',
  wasteSegregationRate: 'Waste Segregation',
  waterConservationScore: 'Water Conservation',
  publicParticipation: 'Civic Sense',
}

// Keep every score safely between 0 and 100.
export function clampScore(value) {
  return Math.max(0, Math.min(100, Math.round(value)))
}

// Turn the static city JSON array into mutable game state keyed by city id.
export function createInitialCityStates(cities) {
  const stateById = {}

  for (const city of cities) {
    stateById[city.id] = {
      ...city,
      stats: { ...city.stats },
      completedDilemmaIds: [],
      lastDecision: null,
    }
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
  const nextStats = {
    ...city.stats,
    budgetLakhs: Math.max(0, city.stats.budgetLakhs - cost),
  }

  const actualDeltas = {}

  for (const [statKey, rawDelta] of Object.entries(choice.effects || {})) {
    if (typeof nextStats[statKey] !== 'number') continue
    const before = nextStats[statKey]
    const after = clampScore(before + rawDelta)
    nextStats[statKey] = after
    actualDeltas[statKey] = after - before
  }

  return {
    ...city,
    stats: nextStats,
    completedDilemmaIds: city.completedDilemmaIds.includes(dilemma.id)
      ? city.completedDilemmaIds
      : [...city.completedDilemmaIds, dilemma.id],
    lastDecision: {
      dilemmaId: dilemma.id,
      dilemmaTitle: dilemma.title,
      choiceLabel: choice.label,
      outcome: choice.outcome,
      costLakhs: cost,
      deltas: actualDeltas,
    },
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

// Reset a single city back to its original JSON stats and dilemmas.
export function resetCityState(originalCity) {
  return {
    ...originalCity,
    stats: { ...originalCity.stats },
    completedDilemmaIds: [],
    lastDecision: null,
  }
}
