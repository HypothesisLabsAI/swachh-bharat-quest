import { useEffect, useState } from 'react'
import { playChallanStamp, playDholCelebration, playFail, playSuccess } from '../services/soundEngine'

const CIVIC_SCENARIOS = [
  {
    q: 'Sharma Uncle puts kitchen peels inside a Dry Blue Bin saying "Plastic pouch ke andar hi toh hai!" What’s the real Swachh fix?',
    options: [
      { label: 'Teach him "Har Din 2 Bin" — empty wet peels out of the pouch into Green Bin', ok: true },
      { label: 'Spray room freshener on the blue bin and close the lid fast', ok: false },
      { label: 'Throw the pouch over the boundary wall before 7 AM gaadi arrives', ok: false },
    ],
    goodQuip: 'Sharma Uncle switched to 2 bins — chai tapri claps! 👏',
    badQuip: 'Arey! Plastic lock makes organic waste rot in landfills, not compost!',
  },
  {
    q: 'Your cousin drops dead AA batteries & expired cough syrup into the wet kitchen dustbin. What do you do?',
    options: [
      { label: 'Bag separately for the Red/Black Domestic Hazardous slot', ok: true },
      { label: 'Wash the batteries once so they become recyclable Dry Waste', ok: false },
      { label: 'Crush them under wet peels so compost microbes eat them', ok: false },
    ],
    goodQuip: 'Toxins stopped before hitting groundwater! Hero move! 🔋',
    badQuip: 'Heavy metals + old syrups ruin an entire compost batch!',
  },
  {
    q: 'Colony RWA plans a 300-plate Sunday Bhandara. Which zero-waste plan saves the street cleanest?',
    options: [
      { label: 'Steel thalis + banana/leaf plates + dedicated wet-waste drum', ok: true },
      { label: 'Hand out shiny multi-layer thermocol plates so they look neat', ok: false },
      { label: 'Burn all leftover plates in the park corner at midnight', ok: false },
    ],
    goodQuip: 'Bhandara rocked with ZERO single-use plastic trash! 🍛✨',
    badQuip: 'Thermocol & burning plastic triggers toxic smoke + ₹5,000 NGT fine!',
  },
  {
    q: 'Monsoon clouds roll in tonight and the Bazaar Nala grille is jammed with chips wrappers. Fastest ward move?',
    options: [
      { label: 'Mechanized drain desilting + mesh traps + fine serial littering shops', ok: true },
      { label: 'Put a "Rain Please Wait" poster and repaint the curb yellow', ok: false },
      { label: 'Send Safaimitras inside bare-handed to rush before 6 PM', ok: false },
    ],
    goodQuip: 'Zero waterlogging + 100% Safaimitra PPE safety! 🫡',
    badQuip: 'Unsafe manual entry or cosmetic paint floods the market within 20 mins!',
  },
  {
    q: 'What actually kept Indore #1 in Swachh Survekshan year after year (not just truck paint)?',
    options: [
      { label: '100% door-to-door segregated collection + strict citizen habit + composting', ok: true },
      { label: 'Hidden giant trucks dumping mixed waste 40 km outside town', ok: false },
      { label: 'Bribing judges with poha-jalebi every inspection morning', ok: false },
    ],
    goodQuip: 'Indore mastery unlocked — 100% segregation FTW! 🏆',
    badQuip: 'Secretly dumping outside the city only shifts garbage mountains!',
  },
]

// Hinglish Nukkad Natak Rapid-Fire Civic Show inside the Municipal & School Hub!
function DilemmaCard({ city, onChoose }) {
  const [phase, setPhase] = useState('intro')
  const [index, setIndex] = useState(0)
  const [score, setScore] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [timeLeft, setTimeLeft] = useState(30)
  const [quip, setQuip] = useState(null)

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
    setTimeLeft(30)
    setQuip(null)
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

  function answer(isOk, scenario) {
    const nextCorrect = isOk ? correct + 1 : correct
    const nextScore = isOk ? score + 100 : score
    if (isOk) {
      playSuccess(nextCorrect)
      setQuip({ ok: true, text: scenario.goodQuip })
    } else {
      playFail()
      setQuip({ ok: false, text: scenario.badQuip })
    }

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
    <div className="flex min-h-[380px] flex-col justify-center bg-gradient-to-br from-emerald-50 via-cream to-amber-50 p-5 sm:p-6">
      {phase === 'intro' && (
        <div className="mx-auto max-w-lg text-center">
          <span className="inline-block -skew-x-6 rounded-lg border-2 border-ink bg-emerald-400 px-3 py-1 text-[11px] font-black uppercase text-ink shadow-[2px_2px_0_#111]">
            Nukkad Natak · {city.name}
          </span>
          <h3 className="mt-3 text-3xl font-black text-emerald-india">
            Swachh Tamasha 🎤
          </h3>
          <p className="mt-2 text-sm font-semibold text-ink/80">
            Outsmart <strong>5 classic desi mohalla excuses</strong> on stage in{' '}
            <strong>30 seconds</strong>! Pick the real Swachh Survekshan fix over
            mohalla jugaad to level up <strong>{city.name}</strong>!
          </p>
          <button
            type="button"
            onClick={start}
            className="mt-6 -skew-x-6 cursor-pointer rounded-xl border-[3px] border-ink bg-emerald-500 px-8 py-3 text-base font-black uppercase text-white shadow-[5px_5px_0_#111] hover:scale-105"
          >
            Start Nukkad Show →
          </button>
        </div>
      )}

      {phase === 'playing' && current && (
        <div className="mx-auto w-full max-w-xl">
          <div className="mb-3 flex items-center justify-between text-xs font-black">
            <span className="rounded-lg border-2 border-ink bg-white px-3 py-1 text-ink">
              Scene {index + 1}/{CIVIC_SCENARIOS.length} · Score {score}
            </span>
            <span
              className={`rounded-lg border-2 border-ink px-3 py-1 ${
                timeLeft <= 7 ? 'bg-red-600 text-white animate-pulse' : 'bg-saffron text-ink'
              }`}
            >
              ⏱ {timeLeft}s
            </span>
          </div>

          {quip && (
            <div
              className={`mb-2.5 rounded-xl border-2 border-ink px-3 py-1.5 text-xs font-black ${
                quip.ok ? 'bg-emerald-200 text-ink' : 'bg-red-100 text-red-800'
              }`}
            >
              🎤 Host: {quip.text}
            </div>
          )}

          <div className="rounded-2xl border-[3px] border-ink bg-white p-5 shadow-[4px_4px_0_#1F2A24]">
            <h4 className="text-base font-black text-ink sm:text-lg">{current.q}</h4>
            <div className="mt-4 grid grid-cols-1 gap-2.5">
              {current.options.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => answer(opt.ok, current)}
                  className="cursor-pointer rounded-xl border-2 border-ink bg-cream p-3 text-left text-xs font-black text-ink shadow-[3px_3px_0_#111] transition-transform hover:-translate-y-0.5 hover:bg-saffron"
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
            {correct > 0 ? 'Nukkad Show Complete!' : '0 Right Answers — Try Again!'}
          </span>
          <h3 className="mt-3 text-3xl font-black text-emerald-india">
            {correct}/{CIVIC_SCENARIOS.length} Right · {score} pts!
          </h3>
          {quip && (
            <p className="mt-1.5 text-xs font-black text-ink/75">🎤 {quip.text}</p>
          )}
          <p className="mt-1.5 text-sm font-semibold text-ink/80">
            {correct === 0
              ? 'Score at least 1 right answer to earn Civic Sense & XP!'
              : 'Civic Sense, Cleanliness & 50-Level XP updated live!'}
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
