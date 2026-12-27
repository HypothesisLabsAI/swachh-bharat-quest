import {
  formatEffectList,
  getLandmarkStatus,
} from '../engine/cleanlinessEngine'

// Visual inline SVG illustration that transforms across 3 restoration stages:
// Stage 0 = Needs Cleanup, Stage 1 = Unlocked & Ready, Stage 2 = Restored!
function LandmarkScene({ stage, cityName }) {
  const skyFill =
    stage === 2 ? '#FEF3C7' : stage === 1 ? '#E0F2FE' : '#E7E5E4'
  const sunFill =
    stage === 2 ? '#F59E0B' : stage === 1 ? '#FBBF24' : '#A8A29E'
  const groundFill =
    stage === 2 ? '#046A38' : stage === 1 ? '#65A30D' : '#A8A29E'
  const buildingFill =
    stage === 2 ? '#E07A16' : stage === 1 ? '#D97706' : '#78716C'
  const roofFill =
    stage === 2 ? '#B45309' : stage === 1 ? '#92400E' : '#57534E'

  return (
    <svg
      viewBox="0 0 420 150"
      className="h-36 w-full rounded-2xl border border-cream-warm"
      role="img"
      aria-label={`${cityName} landmark visual status`}
    >
      {/* Sky */}
      <rect x="0" y="0" width="420" height="150" fill={skyFill} />

      {/* Sun */}
      <circle cx="355" cy="36" r="20" fill={sunFill} opacity={stage === 2 ? 0.95 : 0.65} />

      {/* Sparkles when restored */}
      {stage === 2 && (
        <g fill="#046A38" fontSize="14" fontWeight="bold">
          <text x="64" y="42">✦</text>
          <text x="295" y="48">✦</text>
          <text x="198" y="24">✦</text>
        </g>
      )}

      {/* Ground plaza */}
      <rect x="0" y="112" width="420" height="38" fill={groundFill} />
      <rect x="0" y="112" width="420" height="5" fill="#F5E6CC" opacity={stage === 0 ? 0.25 : 0.75} />

      {/* Central heritage monument silhouette */}
      <rect x="135" y="64" width="150" height="48" rx="4" fill={buildingFill} />
      <rect x="155" y="44" width="110" height="22" rx="3" fill={buildingFill} />
      <path d="M180 44 Q210 14 240 44 Z" fill={roofFill} />
      <path d="M135 64 Q150 42 165 64 Z" fill={roofFill} />
      <path d="M255 64 Q270 42 285 64 Z" fill={roofFill} />

      {/* Arched doorway & windows */}
      <path d="M196 112 L196 90 Q210 78 224 90 L224 112 Z" fill="#FFF8EC" opacity="0.92" />
      <rect x="152" y="76" width="18" height="20" rx="9" fill="#FFF8EC" opacity="0.85" />
      <rect x="250" y="76" width="18" height="20" rx="9" fill="#FFF8EC" opacity="0.85" />

      {/* Stage 0: Litter scraps & smog cloud */}
      {stage === 0 && (
        <g>
          <circle cx="72" cy="128" r="5" fill="#57534E" />
          <rect x="86" y="122" width="10" height="6" rx="2" fill="#DC2626" opacity="0.8" />
          <circle cx="318" cy="130" r="6" fill="#44403C" />
          <rect x="334" y="124" width="12" height="5" rx="2" fill="#E07A16" opacity="0.85" />
          <ellipse cx="95" cy="40" rx="26" ry="10" fill="#A8A29E" opacity="0.5" />
        </g>
      )}

      {/* Stage 1 & 2: Twin segregated bins (Wet green + Dry blue) */}
      {stage >= 1 && (
        <g>
          <rect x="66" y="96" width="14" height="18" rx="2" fill="#046A38" />
          <rect x="64" y="92" width="18" height="4" rx="1" fill="#065F46" />
          <rect x="86" y="96" width="14" height="18" rx="2" fill="#0284C7" />
          <rect x="84" y="92" width="18" height="4" rx="1" fill="#0369A1" />
        </g>
      )}

      {/* Stage 2: Lush trees & clean banner */}
      {stage === 2 && (
        <g>
          <rect x="328" y="92" width="6" height="22" fill="#78350F" />
          <circle cx="331" cy="80" r="18" fill="#0F8A4D" />
          <rect x="368" y="96" width="6" height="18" fill="#78350F" />
          <circle cx="371" cy="86" r="14" fill="#10B981" />
          <circle cx="36" cy="82" r="16" fill="#0F8A4D" />
          <rect x="33" y="96" width="6" height="18" fill="#78350F" />
        </g>
      )}
    </svg>
  )
}

function LandmarkRestoration({ city, onRestoreLandmark }) {
  if (!city?.landmark) {
    return (
      <section className="rounded-3xl border border-cream-warm bg-white/95 p-6 shadow-lg text-sm text-ink/70">
        No Swachhata Landmark has been added for {city?.name} yet.
      </section>
    )
  }

  const { landmark } = city
  const status = getLandmarkStatus(city)
  const rewardEffects = formatEffectList(landmark.effects)
  const stage = city.landmarkRestored
    ? 2
    : city.stats.cleanlinessScore >= landmark.minCleanliness
      ? 1
      : 0

  const stageLabel =
    stage === 2
      ? 'Restored Pride'
      : stage === 1
        ? 'Ready to Restore'
        : 'Needs Cleanup First'

  return (
    <section className="rounded-3xl border border-saffron/40 bg-white/95 p-6 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <span className="inline-block rounded-full bg-emerald-india/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-india">
          Swachhata Landmark Restoration
        </span>
        <span
          className={`rounded-full px-3 py-1 text-[11px] font-bold ${
            stage === 2
              ? 'bg-emerald-india text-white'
              : stage === 1
                ? 'bg-saffron/20 text-saffron-deep'
                : 'bg-cream-warm text-ink/70'
          }`}
        >
          {stageLabel}
        </span>
      </div>

      <LandmarkScene stage={stage} cityName={city.name} />

      <div className="mt-4">
        <h3 className="text-xl font-extrabold text-emerald-india">
          {landmark.name}
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-ink/80">
          {landmark.description}
        </p>
      </div>

      {/* Requirements & rewards */}
      <div className="mt-4 flex flex-wrap gap-2">
        <span className="rounded-full border border-cream-warm bg-cream px-2.5 py-1 text-xs font-semibold text-ink/80">
          Cost: ₹{landmark.costLakhs}L
        </span>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
            city.stats.cleanlinessScore >= landmark.minCleanliness
              ? 'bg-emerald-india/10 text-emerald-india'
              : 'bg-orange-100 text-orange-700'
          }`}
        >
          Min Cleanliness: {landmark.minCleanliness}/100
        </span>
        {rewardEffects.map((item) => (
          <span
            key={item.key}
            className="rounded-full bg-emerald-india/10 px-2.5 py-1 text-xs font-bold text-emerald-india"
          >
            {item.label} {item.text}
          </span>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        {city.landmarkRestored ? (
          <p className="text-sm font-bold text-emerald-india">
            ✨ {landmark.name} is restored and inspiring {city.name}!
          </p>
        ) : (
          <>
            <button
              type="button"
              disabled={!status.canRestore}
              onClick={() => onRestoreLandmark(city.id)}
              className={`rounded-full px-5 py-2.5 text-sm font-bold transition-colors ${
                status.canRestore
                  ? 'cursor-pointer bg-emerald-india text-white hover:bg-emerald-soft shadow-sm'
                  : 'cursor-not-allowed bg-cream-warm text-ink/45'
              }`}
            >
              Restore Landmark (₹{landmark.costLakhs}L)
            </button>
            {status.reason && (
              <span className="text-xs font-medium text-orange-700">
                {status.reason}
              </span>
            )}
          </>
        )}
      </div>
    </section>
  )
}

export default LandmarkRestoration
