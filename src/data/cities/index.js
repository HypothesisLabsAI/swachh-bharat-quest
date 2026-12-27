// Automatically loads every city JSON file in this folder.
// Contributors can add a new city simply by creating a new *.json file here!
const cityModules = import.meta.glob('./*.json', { eager: true })

export const CITIES = Object.values(cityModules)
  .map((mod) => mod.default)
  .sort((a, b) => a.name.localeCompare(b.name))

// Shared helper to color-code cities based on their Cleanliness Score.
export function getCleanlinessTier(score) {
  if (score >= 75) {
    return {
      label: 'Clean',
      color: '#046A38', // emerald-india
      bgClass: 'bg-emerald-india/10',
      textClass: 'text-emerald-india',
      barClass: 'bg-emerald-india',
    }
  }
  if (score >= 55) {
    return {
      label: 'Progressing',
      color: '#E07A16', // saffron-deep
      bgClass: 'bg-saffron/20',
      textClass: 'text-saffron-deep',
      barClass: 'bg-saffron-deep',
    }
  }
  return {
    label: 'Needs Action',
    color: '#DC2626', // red-600
    bgClass: 'bg-red-100',
    textClass: 'text-red-700',
    barClass: 'bg-red-600',
  }
}
