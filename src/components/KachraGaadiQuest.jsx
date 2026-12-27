import { useEffect, useState } from 'react'
import {
  KACHRA_GAADI_ITEMS,
  KACHRA_GAADI_STRATEGIES,
} from '../engine/cleanlinessEngine'

const ROUND_LENGTH = 4
const ROUND_SECONDS = 20

const BINS = [
  {
    id: 'wet',
    label: 'Wet Waste',
    hint: 'Food & organic',
    classes: 'border-emerald-india/40 bg-emerald-india/10 text-emerald-india hover:bg-emerald-india hover:text-white',
    dot: 'bg-emerald-india',
  },
  {
    id: 'dry',
    label: 'Dry Waste',
    hint: 'Clean plastic/paper',
    classes: 'border-sky-600/40 bg-sky-50 text-sky-700 hover:bg-sky-600 hover:text-white',
    dot: 'bg-sky-600',
  },
  {
    id: 'hazardous',
    label: 'Hazardous',
    hint: 'Toxic or sharp',
    classes: 'border-red-600/40 bg-red-50 text-red-700 hover:bg-red-600 hover:text-white',
    dot: 'bg-red-600',
  },
]

// Pick 4 varied household waste items for a quick morning round.
function pickRoundItems() {
  const copy = [...KACHRA_GAADI_ITEMS]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy.slice(0, ROUND_LENGTH)
}

function KachraGaadiQuest({ city, onComplete }) {
  const [phase, setPhase] = useState('setup') // 'setup' | 'playing' | 'done'
  const [strategyId, setStrategyId] = useState('bell-van')
  const [items, setItems] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS)
  const [feedback, setFeedback] = useState(null)

  const selectedStrategy =
    KACHRA_GAADI_STRATEGIES.find((s) => s.id === strategyId) ||
    KACHRA_GAADI_STRATEGIES[0]

  // Countdown timer while the 7 AM round is active.
  useEffect(() => {
    if (phase !== 'playing') return undefined

    const timerId = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerId)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timerId)
  }, [phase])

  // Finish the round cleanly when time runs out.
  useEffect(() => {
    if (phase === 'playing' && timeLeft === 0) {
      finishRound(correctCount)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, phase])

  function startRound() {
    if (city.stats.budgetLakhs < selectedStrategy.costLakhs) return
    setItems(pickRoundItems())
    setCurrentIndex(0)
    setCorrectCount(0)
    setTimeLeft(ROUND_SECONDS)
    setFeedback(null)
    setPhase('playing')
  }

  function finishRound(finalCorrect) {
    setPhase('done')
    onComplete(city.id, {
      strategyId,
      correctCount: finalCorrect,
      totalItems: ROUND_LENGTH,
    })
  }

  function handleSort(binId) {
    if (phase !== 'playing') return
    const item = items[currentIndex]
    if (!item) return

    const isRight = item.bin === binId
    const updatedCorrect = isRight ? correctCount + 1 : correctCount

    setCorrectCount(updatedCorrect)
    setFeedback({
      isRight,
      message: isRight
        ? `Nice! ${item.name} → ${binId.toUpperCase()}.`
        : `Oops — ${item.tip}`,
    })

    const nextIndex = currentIndex + 1
    if (nextIndex >= items.length) {
      finishRound(updatedCorrect)
    } else {
      setCurrentIndex(nextIndex)
    }
  }

  const currentItem = items[currentIndex]

  return (
    <section className="rounded-3xl border border-saffron/40 bg-white/95 p-6 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-block rounded-full bg-saffron/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-saffron-deep">
          Tactical Quest · 7 AM Kachra Gaadi
        </span>
        {city.kachraGaadiCompleted && (
          <span className="rounded-full bg-emerald-india/10 px-3 py-1 text-[11px] font-bold text-emerald-india">
            Best: {city.kachraGaadiBestScore}/{ROUND_LENGTH} sorted
          </span>
        )}
      </div>

      {/* Phase 1: Choose dispatch vehicle & start */}
      {phase === 'setup' && (
        <div className="mt-3">
          <h3 className="text-xl font-extrabold text-emerald-india">
            Morning Route Dispatch — {city.name}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-ink/80">
            The 7 AM musical tipper van is ready! Pick a dispatch van, then sort{' '}
            <strong>{ROUND_LENGTH} household bags</strong> into the right bin
            before the <strong>{ROUND_SECONDS}-second</strong> bell runs out.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {KACHRA_GAADI_STRATEGIES.map((strategy) => {
              const affordable = city.stats.budgetLakhs >= strategy.costLakhs
              const isSelected = strategyId === strategy.id

              return (
                <button
                  key={strategy.id}
                  type="button"
                  disabled={!affordable}
                  onClick={() => setStrategyId(strategy.id)}
                  className={`rounded-2xl border p-4 text-left transition-all ${
                    !affordable
                      ? 'cursor-not-allowed border-cream-warm bg-gray-50 opacity-60'
                      : isSelected
                        ? 'cursor-pointer border-emerald-india bg-emerald-india/5 shadow-sm'
                        : 'cursor-pointer border-cream-warm bg-cream/70 hover:border-saffron'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-sm font-extrabold text-ink">
                      {strategy.label}
                    </span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-emerald-india border border-cream-warm">
                      {strategy.costLakhs === 0 ? 'Free' : `₹${strategy.costLakhs}L`}
                    </span>
                  </div>
                  <p className="text-xs text-ink/75">{strategy.description}</p>
                </button>
              )
            })}
          </div>

          <button
            type="button"
            onClick={startRound}
            disabled={city.stats.budgetLakhs < selectedStrategy.costLakhs}
            className="mt-5 cursor-pointer rounded-full bg-emerald-india px-6 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-soft disabled:cursor-not-allowed disabled:bg-cream-warm disabled:text-ink/45"
          >
            Start 7 AM Round →
          </button>
        </div>
      )}

      {/* Phase 2: Timed segregation sorting */}
      {phase === 'playing' && currentItem && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs font-bold text-ink/70 mb-2">
            <span>
              Stop {currentIndex + 1} of {ROUND_LENGTH} · Sorted: {correctCount}
            </span>
            <span className={timeLeft <= 6 ? 'text-red-600' : 'text-emerald-india'}>
              {timeLeft}s left
            </span>
          </div>

          {/* Timer bar */}
          <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-cream-warm">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                timeLeft <= 6 ? 'bg-red-600' : 'bg-saffron-deep'
              }`}
              style={{ width: `${(timeLeft / ROUND_SECONDS) * 100}%` }}
            />
          </div>

          {/* Active item card */}
          <div className="rounded-2xl border border-cream-warm bg-cream p-5 text-center">
            <div className="text-4xl mb-2" aria-hidden="true">
              {currentItem.icon}
            </div>
            <p className="text-lg font-extrabold text-ink">{currentItem.name}</p>
            <p className="text-xs text-ink/60 mt-1">
              Which compartment on the Kachra Gaadi should this go into?
            </p>
          </div>

          {/* 3 bin buttons */}
          <div className="mt-4 grid grid-cols-3 gap-2.5">
            {BINS.map((bin) => (
              <button
                key={bin.id}
                type="button"
                onClick={() => handleSort(bin.id)}
                className={`cursor-pointer rounded-2xl border p-3 text-center transition-colors ${bin.classes}`}
              >
                <div className="text-xs font-extrabold">{bin.label}</div>
                <div className="text-[10px] opacity-80 mt-0.5">{bin.hint}</div>
              </button>
            ))}
          </div>

          {feedback && (
            <p
              className={`mt-3 text-xs font-semibold ${
                feedback.isRight ? 'text-emerald-india' : 'text-orange-700'
              }`}
            >
              {feedback.message}
            </p>
          )}
        </div>
      )}

      {/* Phase 3: Round summary */}
      {phase === 'done' && (
        <div className="mt-3">
          <h3 className="text-xl font-extrabold text-emerald-india">
            Round Complete: {correctCount}/{ROUND_LENGTH} Sorted!
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-ink/80">
            {city.lastDecision?.type === 'kachra-gaadi'
              ? city.lastDecision.outcome
              : 'Your morning route stats have been applied to the city!'}
          </p>

          {feedback && (
            <p className="mt-2 text-xs text-ink/65">
              Last stop: {feedback.message}
            </p>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="cursor-pointer rounded-full bg-emerald-india px-5 py-2 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-soft"
            >
              Run Another Round
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

export default KachraGaadiQuest
