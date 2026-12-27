import {
  canAffordChoice,
  formatEffectList,
  getNextDilemma,
} from '../engine/cleanlinessEngine'

// Displays the active Ward Panchayat Dilemma decision card (or its outcome).
function DilemmaCard({ city, onChoose, onResetCity }) {
  if (!city) return null

  const activeDilemma = getNextDilemma(city)
  const lastDecision = city.lastDecision

  // Show the outcome summary once the player has resolved the city's dilemma.
  if (!activeDilemma) {
    const appliedEffects = formatEffectList(lastDecision?.deltas)

    return (
      <section className="rounded-3xl border border-emerald-india/30 bg-white/95 p-6 shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-block rounded-full bg-emerald-india/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-india">
              Ward Panchayat Resolved · {city.name}
            </span>
            <h3 className="mt-2 text-lg font-extrabold text-ink">
              {lastDecision?.dilemmaTitle || 'All dilemmas completed!'}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onResetCity(city.id)}
            className="cursor-pointer rounded-full border border-cream-warm bg-cream px-4 py-1.5 text-xs font-semibold text-ink/80 transition-colors hover:border-saffron hover:text-ink"
          >
            Reset {city.name}
          </button>
        </div>

        {lastDecision && (
          <div className="mt-4 rounded-2xl border border-emerald-india/20 bg-cream/80 p-4">
            <p className="text-xs font-semibold text-ink/60">
              Your decision:{' '}
              <span className="text-ink">{lastDecision.choiceLabel}</span>
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink/85">
              {lastDecision.outcome}
            </p>

            {/* Exact stat changes applied */}
            <div className="mt-3 flex flex-wrap gap-2">
              {lastDecision.costLakhs > 0 && (
                <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">
                  Budget -₹{lastDecision.costLakhs}L
                </span>
              )}
              {appliedEffects.map((item) => (
                <span
                  key={item.key}
                  className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                    item.value > 0
                      ? 'bg-emerald-india/10 text-emerald-india'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  {item.label} {item.text}
                </span>
              ))}
            </div>
          </div>
        )}

        <p className="mt-3 text-xs text-ink/65">
          Check the updated stats on the right and the marker color on the map
          above. Click <span className="font-semibold">Reset {city.name}</span>{' '}
          to try the other option!
        </p>
      </section>
    )
  }

  return (
    <section className="rounded-3xl border border-saffron/40 bg-white/95 p-6 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-block rounded-full bg-saffron/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-saffron-deep">
          Ward Panchayat Dilemma · {activeDilemma.category}
        </span>
        <span className="text-xs font-semibold text-ink/60">
          Available Budget:{' '}
          <span className="font-extrabold text-emerald-india">
            ₹{city.stats.budgetLakhs}L
          </span>
        </span>
      </div>

      <h3 className="mt-3 text-xl font-extrabold text-emerald-india">
        {activeDilemma.title}
      </h3>
      <p className="mt-1.5 text-sm leading-relaxed text-ink/80">
        {activeDilemma.description}
      </p>

      {/* Playable choice cards */}
      <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
        {activeDilemma.choices.map((choice) => {
          const affordable = canAffordChoice(city.stats, choice)
          const previewEffects = formatEffectList(choice.effects)

          return (
            <button
              key={choice.id}
              type="button"
              disabled={!affordable}
              onClick={() => onChoose(city.id, activeDilemma, choice)}
              className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition-all ${
                affordable
                  ? 'cursor-pointer border-cream-warm bg-cream/70 hover:border-emerald-india hover:bg-emerald-india/5 hover:shadow-md'
                  : 'cursor-not-allowed border-cream-warm bg-gray-50 opacity-60'
              }`}
            >
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-ink border border-cream-warm">
                    Cost: ₹{choice.costLakhs}L
                  </span>
                  {affordable ? (
                    <span className="text-xs font-bold text-emerald-india group-hover:underline">
                      Choose →
                    </span>
                  ) : (
                    <span className="text-xs font-bold text-red-600">
                      Low budget
                    </span>
                  )}
                </div>
                <p className="text-sm font-bold leading-snug text-ink">
                  {choice.label}
                </p>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {previewEffects.map((item) => (
                  <span
                    key={item.key}
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      item.value > 0
                        ? 'bg-emerald-india/10 text-emerald-india'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {item.label} {item.text}
                  </span>
                ))}
              </div>
            </button>
          )
        })}
      </div>
    </section>
  )
}

export default DilemmaCard
