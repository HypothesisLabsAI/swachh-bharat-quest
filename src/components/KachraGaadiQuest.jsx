import { useEffect, useState } from 'react'
import { KACHRA_GAADI_ITEMS } from '../engine/cleanlinessEngine'
import {
  playDholCelebration,
  playFail,
  playGaadiChime,
  playSuccess,
} from '../services/soundEngine'

const ROUND_LENGTH = 6
const ROUND_SECONDS = 22

const BINS = [
  {
    id: 'wet',
    label: 'Wet Waste',
    hint: 'Food & organic',
    classes: 'border-ink bg-emerald-500 text-white hover:bg-emerald-600 shadow-[3px_3px_0_#111]',
  },
  {
    id: 'dry',
    label: 'Dry Waste',
    hint: 'Plastic & paper',
    classes: 'border-ink bg-sky-500 text-white hover:bg-sky-600 shadow-[3px_3px_0_#111]',
  },
  {
    id: 'hazardous',
    label: 'Hazardous',
    hint: 'Toxic or sharp',
    classes: 'border-ink bg-red-600 text-white hover:bg-red-700 shadow-[3px_3px_0_#111]',
  },
]

function pickRoundItems() {
  const copy = [...KACHRA_GAADI_ITEMS]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy.slice(0, ROUND_LENGTH)
}

// Fast zero-budget timed segregation arcade game!
function KachraGaadiQuest({ city, onComplete, onMiss }) {
  const [phase, setPhase] = useState('intro')
  const [items, setItems] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [combo, setCombo] = useState(1)
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS)
  const [feedback, setFeedback] = useState(null)

  useEffect(() => {
    if (phase !== 'playing') return undefined
    const timerId = setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => clearInterval(timerId)
  }, [phase])

  useEffect(() => {
    if (phase === 'playing' && timeLeft === 0) {
      finishRound(correctCount)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, phase])

  function startRound() {
    playGaadiChime()
    setItems(pickRoundItems())
    setCurrentIndex(0)
    setCorrectCount(0)
    setCombo(1)
    setTimeLeft(ROUND_SECONDS)
    setFeedback(null)
    setPhase('playing')
  }

  function finishRound(finalCorrect) {
    setPhase('done')
    if (finalCorrect === ROUND_LENGTH) playDholCelebration()
    onComplete(city.id, {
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
    const nextCombo = isRight ? combo + 1 : 1

    setCorrectCount(updatedCorrect)
    setCombo(nextCombo)

    if (isRight) {
      playSuccess(nextCombo)
      setFeedback({ isRight: true, message: `BOOM! ${item.name} → ${binId.toUpperCase()}! (x${nextCombo})` })
    } else {
      playFail()
      onMiss?.(`Wrong bin! ${item.tip}`)
      setFeedback({ isRight: false, message: item.tip })
    }

    const nextIndex = currentIndex + 1
    if (nextIndex >= items.length) {
      finishRound(updatedCorrect)
    } else {
      setCurrentIndex(nextIndex)
    }
  }

  const currentItem = items[currentIndex]

  return (
    <div className="flex min-h-[360px] flex-col justify-center bg-gradient-to-br from-amber-50 via-cream to-emerald-50 p-6">
      {phase === 'intro' && (
        <div className="mx-auto max-w-lg text-center">
          <span className="inline-block -skew-x-6 rounded-lg border-2 border-ink bg-saffron px-3 py-1 text-[11px] font-black uppercase text-ink shadow-[2px_2px_0_#111]">
            Residential Colony · {city.name}
          </span>
          <h3 className="mt-3 text-3xl font-black text-emerald-india">
            Gaadiwala Aaya! 🚛
          </h3>
          <p className="mt-2 text-sm font-semibold text-ink/80">
            The morning tipper bell is ringing! Sort <strong>{ROUND_LENGTH} household bags</strong> into{' '}
            <strong>Wet / Dry / Hazardous</strong> bins before the{' '}
            <strong>{ROUND_SECONDS}-second</strong> clock runs out!
          </p>
          <button
            type="button"
            onClick={startRound}
            className="mt-6 -skew-x-6 cursor-pointer rounded-xl border-[3px] border-ink bg-emerald-500 px-8 py-3 text-base font-black uppercase text-white shadow-[5px_5px_0_#111] hover:scale-105"
          >
            Start 7 AM Rush →
          </button>
        </div>
      )}

      {phase === 'playing' && currentItem && (
        <div className="mx-auto w-full max-w-xl">
          <div className="mb-2 flex items-center justify-between text-xs font-black">
            <span className="rounded-lg border-2 border-ink bg-white px-2.5 py-1 text-ink">
              Bag {currentIndex + 1}/{ROUND_LENGTH} · ✅ {correctCount} · 🔥x{combo}
            </span>
            <span
              className={`rounded-lg border-2 border-ink px-2.5 py-1 ${
                timeLeft <= 6 ? 'bg-red-600 text-white animate-pulse' : 'bg-saffron text-ink'
              }`}
            >
              ⏱ {timeLeft}s left
            </span>
          </div>

          <div className="mb-4 h-3 w-full overflow-hidden rounded-full border-2 border-ink bg-white">
            <div
              className={`h-full transition-all duration-300 ${timeLeft <= 6 ? 'bg-red-600' : 'bg-emerald-500'}`}
              style={{ width: `${(timeLeft / ROUND_SECONDS) * 100}%` }}
            />
          </div>

          <div className="rounded-2xl border-[3px] border-ink bg-white p-6 text-center shadow-[4px_4px_0_#1F2A24]">
            <div className="text-5xl mb-2" aria-hidden="true">
              {currentItem.icon}
            </div>
            <p className="text-2xl font-black text-ink">{currentItem.name}</p>
            <p className="mt-1 text-xs font-bold text-ink/60">
              Tap the correct bin on the Kachra Gaadi!
            </p>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3">
            {BINS.map((bin) => (
              <button
                key={bin.id}
                type="button"
                onClick={() => handleSort(bin.id)}
                className={`cursor-pointer rounded-2xl border-[3px] px-2 py-4 text-center transition-transform active:scale-95 ${bin.classes}`}
              >
                <div className="text-sm font-black uppercase">{bin.label}</div>
                <div className="mt-0.5 text-[10px] font-bold opacity-90">{bin.hint}</div>
              </button>
            ))}
          </div>

          {feedback && (
            <p
              className={`mt-3 text-center text-xs font-black ${
                feedback.isRight ? 'text-emerald-india' : 'text-red-600'
              }`}
            >
              {feedback.message}
            </p>
          )}
        </div>
      )}

      {phase === 'done' && (
        <div className="mx-auto max-w-md text-center">
          <span className="inline-block -skew-x-6 rounded-lg border-2 border-ink bg-saffron px-4 py-1 text-xs font-black uppercase text-ink">
            Morning Round Complete!
          </span>
          <h3 className="mt-3 text-3xl font-black text-emerald-india">
            {correctCount}/{ROUND_LENGTH} Sorted Right!
          </h3>
          <p className="mt-2 text-sm font-semibold text-ink/80">
            {city.lastDecision?.type === 'kachra-gaadi'
              ? city.lastDecision.outcome
              : 'XP and Colony Cleanliness updated live!'}
          </p>
          <button
            type="button"
            onClick={startRound}
            className="mt-5 -skew-x-6 cursor-pointer rounded-xl border-[3px] border-ink bg-emerald-500 px-7 py-2.5 text-sm font-black uppercase text-white shadow-[4px_4px_0_#111] hover:scale-105"
          >
            Play Again ↻
          </button>
        </div>
      )}
    </div>
  )
}

export default KachraGaadiQuest
