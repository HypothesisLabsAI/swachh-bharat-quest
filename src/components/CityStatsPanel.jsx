import { getCleanlinessTier } from '../data/cities'

// Reusable progress bar for percentage-based city stats.
function StatBar({ label, value, barClass }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="font-medium text-ink/75">{label}</span>
        <span className="font-bold text-ink">{value}/100</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-cream-warm">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barClass}`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  )
}

function formatPopulation(population) {
  return `${(population / 1000000).toFixed(1)}M`
}

function CityStatsPanel({ cities, selectedCity, onSelectCity }) {
  const tier = selectedCity
    ? getCleanlinessTier(selectedCity.stats.cleanlinessScore)
    : null
  const firstDilemma = selectedCity?.dilemmas?.[0]

  return (
    <aside className="flex flex-col gap-5 rounded-3xl border border-saffron/30 bg-white/95 p-6 shadow-lg">
      {/* Quick city switcher pills */}
      <div>
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-ink/55">
          Select a City ({cities.length})
        </p>
        <div className="flex flex-wrap gap-2">
          {cities.map((city) => {
            const cityTier = getCleanlinessTier(city.stats.cleanlinessScore)
            const isActive = selectedCity?.id === city.id
            return (
              <button
                key={city.id}
                type="button"
                onClick={() => onSelectCity(city.id)}
                className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'border-emerald-india bg-emerald-india text-white shadow-sm'
                    : 'border-cream-warm bg-cream text-ink/80 hover:border-saffron'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full border border-white/80"
                  style={{ backgroundColor: cityTier.color }}
                />
                {city.name}
              </button>
            )
          })}
        </div>
      </div>

      {/* Selected city details */}
      {selectedCity ? (
        <>
          <div className="border-t border-cream-warm pt-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-2xl font-extrabold text-emerald-india">
                  {selectedCity.name}
                </h2>
                <p className="text-sm text-ink/65">
                  {selectedCity.state} · {selectedCity.nickname}
                </p>
              </div>
              <span
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${tier.bgClass} ${tier.textClass}`}
              >
                {tier.label}
              </span>
            </div>

            {/* Big Cleanliness Score highlight */}
            <div className="mt-4 rounded-2xl bg-cream p-4 border border-cream-warm">
              <div className="flex items-baseline justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-ink/60">
                  Cleanliness Score
                </span>
                <span className={`text-3xl font-extrabold ${tier.textClass}`}>
                  {selectedCity.stats.cleanlinessScore}
                  <span className="text-sm font-semibold text-ink/45">/100</span>
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-cream-warm">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${tier.barClass}`}
                  style={{ width: `${selectedCity.stats.cleanlinessScore}%` }}
                />
              </div>
            </div>
          </div>

          {/* Core civic metrics */}
          <div className="space-y-3">
            <StatBar
              label="Waste Segregation"
              value={selectedCity.stats.wasteSegregationRate}
              barClass="bg-emerald-soft"
            />
            <StatBar
              label="Water Conservation"
              value={selectedCity.stats.waterConservationScore}
              barClass="bg-sky-600"
            />
            <StatBar
              label="Civic Participation"
              value={selectedCity.stats.publicParticipation}
              barClass="bg-saffron-deep"
            />
          </div>

          {/* Population & municipal budget */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-cream-warm bg-cream/70 p-3">
              <p className="text-[11px] font-medium text-ink/60">Population</p>
              <p className="text-lg font-extrabold text-ink">
                {formatPopulation(selectedCity.stats.population)}
              </p>
            </div>
            <div className="rounded-2xl border border-cream-warm bg-cream/70 p-3">
              <p className="text-[11px] font-medium text-ink/60">
                Municipal Budget
              </p>
              <p className="text-lg font-extrabold text-emerald-india">
                ₹{selectedCity.stats.budgetLakhs}L
              </p>
            </div>
          </div>

          {/* Preview of upcoming civic dilemma (playable in Milestone 2) */}
          {firstDilemma && (
            <div className="rounded-2xl border border-saffron/40 bg-saffron/10 p-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-saffron-deep mb-1">
                Upcoming Ward Dilemma · {firstDilemma.category}
              </p>
              <h3 className="text-sm font-bold text-ink">
                {firstDilemma.title}
              </h3>
              <p className="mt-1 text-xs text-ink/75 leading-relaxed">
                {firstDilemma.description}
              </p>
              <p className="mt-2.5 text-[11px] font-semibold text-emerald-india">
                Interactive decision cards unlock in Milestone 2.
              </p>
            </div>
          )}
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-saffron/40 bg-cream/60 p-8 text-center">
          <p className="text-sm font-bold text-emerald-india mb-1">
            Pick a city on the map
          </p>
          <p className="text-xs text-ink/70 leading-relaxed">
            Click any color-coded marker to inspect its cleanliness score,
            budget, and local civic challenge.
          </p>
        </div>
      )}
    </aside>
  )
}

export default CityStatsPanel
