import { useEffect, useState } from 'react'
import { playChallanStamp, playDholCelebration, playFail, playSuccess } from '../services/soundEngine'

const CIVIC_SCENARIOS = [
  {
    q: 'A shopkeeper gives out banned single-use plastic bags. Best long-term Swachh move?',
    options: [
      { label: 'Supply cloth bags via women SHGs + awareness', ok: true },
      { label: 'Ignore it unless VIPs visit the market', ok: false },
    ],
  },
  {
    q: 'How should households dispose of used AA batteries & expired medicines?',
    options: [
      { label: 'Mix into Wet Waste for composting', ok: false },
      { label: 'Keep separate in Domestic Hazardous bin', ok: true },
    ],
  },
  {
    q: 'What is the #1 rule for Safaimitras (sanitation workers) cleaning drains?',
    options: [
      { label: 'Mechanized suction machines + full PPE gear', ok: true },
      { label: 'Send workers inside without safety equipment', ok: false },
    ],
  },
  {
    q: 'Monsoon forecast shows heavy rain tonight. First ward priority?',
    options: [
      { label: 'Repaint the roadside wall', ok: false },
      { label: 'Desilt clogged storm drains & install mesh traps', ok: true },
    ],
  },
  {
    q: 'How did Indore stay #1 cleanest city in Swachh Survekshan?',
    options: [
      { label: '100% door-to-door segregated pickup & citizen habit', ok: true },
      { label: 'Dumping mixed garbage outside city limits', ok: false },
    ],
  },
]

// Fast zero-budget timed Civic Rapid-Fire Game inside the Ward Hub zone!
function DilemmaCard({ city, onChoose }) {
  const [phase, setPhase] = useState('intro')
  const [index, setIndex] = useState(0)
  const [score, setScore] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [timeLeft, setTimeLeft] = useState(25)

  useEffect(() => {
    if (phase !== 'playing') return undefined
    const id = setInterval(() => {
      setTimeLeft((t) => (t <= 1 ? 0 : t - 1))
    }, 1000)
    return () => clearInterval(id)
  }, [phase])

  useEffect(() => {
    if (phase === 'playing' && timeLeft === 0) {
      finish(correct, score)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, phase])

  function start() {
    playChallanStamp()
    setIndex(0)
    setScore(0)
    setCorrect(0)
    setTimeLeft(25)
    setPhase('playing')
  }

  function finish(finalCorrect, finalScore) {
    setPhase('done')
    if (finalCorrect >= 4) playDholCelebration()
    onChoose(city.id, {
      correctCount: finalCorrect,
      total: CIVIC_SCENARIOS.length,
      score: finalScore,
    })
  }

  function answer(isOk) {
    const nextCorrect = isOk ? correct + 1 : correct
    const nextScore = isOk ? score + 100 : score
    if (isOk) playSuccess(nextCorrect)
    else playFail()

    setCorrect(nextCorrect)
    setScore(nextScore)

    if (index + 1 >= CIVIC_SCENARIOS.length) {
      finish(nextCorrect, nextScore)
    } else {
      setIndex(index + 1)
    }
  }

  const current = CIVIC_SCENARIOS[index]

  return (
    <div className="flex min-h-[360px] flex-col justify-center bg-gradient-to-br from-emerald-50 via-cream to-amber-50 p-6">
      {phase === 'intro' && (
        <div className="mx-auto max-w-lg text-center">
          <span className="inline-block -skew-x-6 rounded-lg border-2 border-ink bg-emerald-400 px-3 py-1 text-[11px] font-black uppercase text-ink shadow-[2px_2px_0_#111]">
            Municipal &amp; School Hub · {city.name}
          </span>
          <h3 className="mt-3 text-3xl font-black text-emerald-india">
            Swachh Tamasha 🎤
          </h3>
          <p className="mt-2 text-sm font-semibold text-ink/80">
            Answer <strong>5 real Swachh Survekshan scenarios</strong> against a{' '}
            <strong>25-second timer</strong> to train citizens &amp; boost{' '}
            <strong>{city.name}</strong>'s rank!
          </p>
          <button
            type="button"
            onClick={start}
            className="mt-6 -skew-x-6 cursor-pointer rounded-xl border-[3px] border-ink bg-emerald-500 px-8 py-3 text-base font-black uppercase text-white shadow-[5px_5px_0_#111] hover:scale-105"
          >
            Start Rapid-Fire →
          </button>
        </div>
      )}

      {phase === 'playing' && current && (
        <div className="mx-auto w-full max-w-xl">
          <div className="mb-3 flex items-center justify-between text-xs font-black">
            <span className="rounded-lg border-2 border-ink bg-white px-3 py-1 text-ink">
              Q{index + 1}/{CIVIC_SCENARIOS.length} · Score {score}
            </span>
            <span className="rounded-lg border-2 border-ink bg-saffron px-3 py-1 text-ink">
              ⏱ {timeLeft}s
            </span>
          </div>
          <div className="rounded-2xl border-[3px] border-ink bg-white p-5 shadow-[4px_4px_0_#1F2A24]">
            <h4 className="text-lg font-black text-ink">{current.q}</h4>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {current.options.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => answer(opt.ok)}
                  className="cursor-pointer rounded-xl border-2 border-ink bg-cream p-3.5 text-left text-xs font-black text-ink shadow-[3px_3px_0_#111] transition-transform hover:-translate-y-0.5 hover:bg-saffron"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {phase === 'done' && (
        <div className="mx-auto max-w-md text-center">
          <span className="inline-block -skew-x-6 rounded-lg border-2 border-ink bg-saffron px-4 py-1 text-xs font-black uppercase text-ink">
            Ward Challenge Complete!
          </span>
          <h3 className="mt-3 text-3xl font-black text-emerald-india">
            {correct}/{CIVIC_SCENARIOS.length} Right · {score} pts!
          </h3>
          <p className="mt-2 text-sm font-semibold text-ink/80">
            Civic Sense, Cleanliness &amp; 50-Level XP updated live!
          </p>
          <button
            type="button"
            onClick={start}
            className="mt-5 -skew-x-6 cursor-pointer rounded-xl border-[3px] border-ink bg-emerald-500 px-7 py-2.5 text-sm font-black uppercase text-white shadow-[4px_4px_0_#111]"
          >
            Play Again ↻
          </button>
        </div>
      )}
    </div>
  )
}

export default DilemmaCard
