// Automatically loads every city JSON file in this folder.
// Contributors can add a new city simply by creating a new *.json file here!
const cityModules = import.meta.glob('./*.json', { eager: true })

export const CITIES = Object.values(cityModules)
  .map((mod) => mod.default)
  .sort((a, b) => a.name.localeCompare(b.name))

// 5-Level Cleanliness Progression used across the map, legend, and stats panel.
export const CLEANLINESS_LEVELS = [
  {
    level: 1,
    min: 0,
    max: 39,
    label: 'Crisis Zone',
    color: '#DC2626', // red-600
    bgClass: 'bg-red-100',
    textClass: 'text-red-700',
    barClass: 'bg-red-600',
  },
  {
    level: 2,
    min: 40,
    max: 54,
    label: 'Needs Action',
    color: '#EA580C', // orange-600
    bgClass: 'bg-orange-100',
    textClass: 'text-orange-700',
    barClass: 'bg-orange-600',
  },
  {
    level: 3,
    min: 55,
    max: 69,
    label: 'Progressing',
    color: '#E07A16', // saffron-deep
    bgClass: 'bg-saffron/20',
    textClass: 'text-saffron-deep',
    barClass: 'bg-saffron-deep',
  },
  {
    level: 4,
    min: 70,
    max: 84,
    label: 'Rising Star',
    color: '#0F8A4D', // emerald-soft
    bgClass: 'bg-emerald-soft/15',
    textClass: 'text-emerald-soft',
    barClass: 'bg-emerald-soft',
  },
  {
    level: 5,
    min: 85,
    max: 100,
    label: 'Swachh Champion',
    color: '#046A38', // emerald-india
    bgClass: 'bg-emerald-india/10',
    textClass: 'text-emerald-india',
    barClass: 'bg-emerald-india',
  },
]

// Return the matching Cleanliness Level metadata for any 0–100 score.
export function getCleanlinessTier(score) {
  const match = CLEANLINESS_LEVELS.find(
    (tier) => score >= tier.min && score <= tier.max,
  )
  return match || CLEANLINESS_LEVELS[0]
}

// Helper to show how many points remain until the next Cleanliness Level.
export function getNextLevelInfo(score) {
  const current = getCleanlinessTier(score)
  const next = CLEANLINESS_LEVELS.find((tier) => tier.level === current.level + 1)
  if (!next) return null
  return {
    nextLevel: next.level,
    nextLabel: next.label,
    pointsNeeded: Math.max(0, next.min - score),
  }
}
