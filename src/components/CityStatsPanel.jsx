import { getCleanlinessTier } from '../data/cities'
import { MAX_CITY_LEVEL, getLevelProgressFromXp } from '../engine/progressionEngine'
import { getCityStars } from '../engine/cleanlinessEngine'

function StarStrip({ count }) {
  return (
    <span
      role="img"
      className="inline-flex items-center gap-0.5 text-sm"
      aria-label={`${count} out of 3 stars`}
    >
      {[1, 2, 3].map((n) => (
        <span
          key={n}
          aria-hidden="true"
          className={n <= count ? 'opacity-100' : 'opacity-25 grayscale'}
        >
          ⭐
        </span>
      ))}
    </span>
  )
}

function DeltaBadge({ delta }) {
  if (!delta) return null
  const isPositive = delta > 0
  return (
    <span
      className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
        isPositive ? 'bg-emerald-india/15 text-emerald-india' : 'bg-red-100 text-red-700'
      }`}
    >
      {isPositive ? `+${delta}` : delta}
    </span>
  )
}

function StatBar({ label, value, barClass, delta }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="font-bold text-ink/75">{label}</span>
        <span className="flex items-center font-black text-ink">
          {value}%
          <DeltaBadge delta={delta} />
        </span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full border border-ink/20 bg-cream-warm">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barClass}`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  )
}

function CityStatsPanel({ cities, selectedCity, onSelectCity }) {
  const tier = selectedCity
    ? getCleanlinessTier(selectedCity.stats.cleanlinessScore)
    : null
  const prog = selectedCity
    ? getLevelProgressFromXp(selectedCity.totalXp || 0)
    : null
  const lastDeltas = selectedCity?.lastDecision?.deltas || {}

  return (
    <aside className="flex flex-col gap-4 rounded-3xl border-[3px] border-ink bg-white p-5 shadow-[5px_5px_0_#1F2A24]">
      <div>
        <p className="mb-2 text-[11px] font-black uppercase tracking-wider text-ink/55">
          Select a City ({cities.length})
        </p>
        <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto pr-1">
          {cities.map((city) => {
            const cityTier = getCleanlinessTier(city.stats.cleanlinessScore)
            const cityProg = getLevelProgressFromXp(city.totalXp || 0)
            const isActive = selectedCity?.id === city.id
            return (
              <button
                key={city.id}
                type="button"
                onClick={() => onSelectCity(city.id)}
                className={`flex cursor-pointer items-center gap-1 rounded-full border-2 px-2.5 py-1 text-[11px] font-black transition-colors ${
                  isActive
                    ? 'border-ink bg-emerald-india text-white shadow-[2px_2px_0_#111]'
                    : 'border-cream-warm bg-cream text-ink/80 hover:border-ink'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${isActive ? 'ring-1 ring-white/85' : ''}`}
                  style={{ backgroundColor: cityTier.color }}
                />
                {city.name}
                <span className="text-[9px] opacity-80">L{cityProg.level}</span>
              </button>
            )
          })}
        </div>
      </div>

      {selectedCity && prog && (
        <>
          <div className="border-t-2 border-cream-warm pt-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-2xl font-black text-emerald-india">
                  {selectedCity.name}
                </h2>
                <p className="text-xs font-bold text-ink/65">
                  {selectedCity.state} · {selectedCity.nickname}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <span
                  className={`inline-block rounded-full border border-ink/20 px-2.5 py-0.5 text-[11px] font-black ${prog.tier.bgClass} ${prog.tier.textClass}`}
                >
                  L{prog.level}/{MAX_CITY_LEVEL}
                </span>
                <div className="mt-1">
                  <StarStrip count={getCityStars(selectedCity)} />
                </div>
              </div>
            </div>

            <div className="mt-3 rounded-2xl border-2 border-ink/15 bg-cream p-3.5">
              <div className="mb-1 flex items-center justify-between text-xs font-black">
                <span className="uppercase text-ink/60">Cleanliness</span>
                <span className={`text-2xl ${tier.textClass}`}>
                  {selectedCity.stats.cleanlinessScore}%
                  <DeltaBadge delta={lastDeltas.cleanlinessScore} />
                </span>
              </div>
              <p className="mb-1 text-[10px] font-bold text-ink/60">
                {prog.tier.label}
              </p>
              <div className="h-2.5 w-full overflow-hidden rounded-full border border-ink/25 bg-white">
                <div
                  className={`h-full transition-all duration-500 ${prog.tier.barClass}`}
                  style={{ width: `${Math.max(4, prog.progressPct)}%` }}
                />
              </div>
              <p className="mt-1.5 text-[10px] font-bold text-ink/65">
                {prog.isMaxLevel
                  ? `MAX LEVEL ${MAX_CITY_LEVEL} — SWACHH LEGEND!`
                  : `XP: ${prog.xpIntoLevel}/${prog.xpForNextLevel} to L${prog.level + 1} · Total ${selectedCity.totalXp || 0} XP`}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <StatBar
              label="Waste Segregation"
              value={selectedCity.stats.wasteSegregationRate}
              barClass="bg-emerald-soft"
              delta={lastDeltas.wasteSegregationRate}
            />
            <StatBar
              label="Water Conservation"
              value={selectedCity.stats.waterConservationScore}
              barClass="bg-sky-600"
              delta={lastDeltas.waterConservationScore}
            />
            <StatBar
              label="Civic Sense"
              value={selectedCity.stats.publicParticipation}
              barClass="bg-saffron-deep"
              delta={lastDeltas.publicParticipation}
            />
          </div>

          <div className="rounded-2xl border-2 border-ink/15 bg-cream/70 p-3">
            <p className="mb-2 text-[10px] font-black uppercase tracking-wider text-ink/60">
              {selectedCity.name} Arcade High Scores
            </p>
            <div className="grid grid-cols-2 gap-1.5 text-[11px] font-bold">
              <div className="rounded-lg bg-white px-2 py-1 border border-cream-warm">
                🏎️ Galli Race: <span className="font-black text-emerald-india">{selectedCity.kaleshBestScore || 0}</span>
              </div>
              <div className="rounded-lg bg-white px-2 py-1 border border-cream-warm">
                🚦 Batti Tod Mat: <span className="font-black text-emerald-india">{selectedCity.trafficBestScore || 0}</span>
              </div>
              <div className="rounded-lg bg-white px-2 py-1 border border-cream-warm">
                🩴 Chappal: <span className="font-black text-emerald-india">{selectedCity.defenseBestScore || 0}</span>
              </div>
              <div className="rounded-lg bg-white px-2 py-1 border border-cream-warm">
                🚛 Gaadiwala: <span className="font-black text-emerald-india">{selectedCity.kachraGaadiBestScore || 0} bags</span>
              </div>
              <div className="rounded-lg bg-white px-2 py-1 border border-cream-warm">
                🌊 Nala Safai: <span className="font-black text-emerald-india">{selectedCity.nalaBlitzBestCleared || 0}/4</span>
              </div>
              <div className="rounded-lg bg-white px-2 py-1 border border-cream-warm">
                🎤 Tamasha: <span className="font-black text-emerald-india">{selectedCity.civicBestScore || 0}/5</span>
              </div>
            </div>
          </div>
        </>
      )}
    </aside>
  )
}

export default CityStatsPanel
