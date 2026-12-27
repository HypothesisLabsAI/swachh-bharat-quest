import { useEffect, useRef, useState } from 'react'
import { KACHRA_GAADI_ITEMS } from '../engine/cleanlinessEngine'
import {
  playClick,
  playDholCelebration,
  playFail,
  playGaadiChime,
  playSuccess,
} from '../services/soundEngine'

const ROUND_SECONDS = 22

const BINS = [
  {
    id: 'wet',
    keyHint: '1',
    label: 'Wet Waste',
    hint: 'Peels & food',
    classes: 'border-ink bg-emerald-500 text-white hover:bg-emerald-600 shadow-[3px_3px_0_#111]',
  },
  {
    id: 'dry',
    keyHint: '2',
    label: 'Dry Waste',
    hint: 'Plastic & paper',
    classes: 'border-ink bg-sky-500 text-white hover:bg-sky-600 shadow-[3px_3px_0_#111]',
  },
  {
    id: 'hazardous',
    keyHint: '3',
    label: 'Hazardous',
    hint: 'Meds, battery, glass',
    classes: 'border-ink bg-red-600 text-white hover:bg-red-700 shadow-[3px_3px_0_#111]',
  },
]

function makeFallingBag(idCounter, laneHint = null, excludeLane = null) {
  const tpl = KACHRA_GAADI_ITEMS[Math.floor(Math.random() * KACHRA_GAADI_ITEMS.length)]
  const allLanes = [18, 50, 82]
  const pool = excludeLane ? allLanes.filter((l) => l !== excludeLane) : allLanes
  const lane = laneHint ?? pool[Math.floor(Math.random() * pool.length)]
  return {
    uid: `bag-${idCounter}`,
    ...tpl,
    xPct: lane,
    yPct: 4,
  }
}

// Fast timed Falling-Bag Sorting Arcade inside Residential Colony!
function KachraGaadiQuest({ city, onComplete, onMiss }) {
  const [phase, setPhase] = useState('intro')
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS)
  const [bags, setBags] = useState([])
  const [correctCount, setCorrectCount] = useState(0)
  const [misses, setMisses] = useState(0)
  const [combo, setCombo] = useState(1)
  const [score, setScore] = useState(0)
  const [truckPct, setTruckPct] = useState(50)
  const [spillFlash, setSpillFlash] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const stateRef = useRef({
    phase: 'intro',
    timeLeft: ROUND_SECONDS,
    bags: [],
    correctCount: 0,
    misses: 0,
    combo: 1,
    score: 0,
    nextBagId: 1,
    spawnElapsed: 0,
  })
  const cbRef = useRef(onComplete)
  cbRef.current = onComplete
  const missCbRef = useRef(onMiss)
  missCbRef.current = onMiss

  function startRound() {
    playGaadiChime()
    const first = makeFallingBag(1, 50)
    stateRef.current = {
      phase: 'playing',
      timeLeft: ROUND_SECONDS,
      bags: [first],
      correctCount: 0,
      misses: 0,
      combo: 1,
      score: 0,
      nextBagId: 2,
      spawnElapsed: 0,
    }
    setBags([first])
    setTimeLeft(ROUND_SECONDS)
    setCorrectCount(0)
    setMisses(0)
    setCombo(1)
    setScore(0)
    setTruckPct(50)
    setFeedback(null)
    setPhase('playing')
  }

  function finishRound() {
    const s = stateRef.current
    if (s.phase !== 'playing') return
    s.phase = 'done'
    setPhase('done')
    if (s.correctCount >= 6 && s.score > 0) playDholCelebration()
    cbRef.current?.(city.id, {
      correctCount: s.correctCount,
      misses: s.misses,
      score: s.score,
      totalItems: Math.max(6, s.correctCount + s.misses),
    })
  }

  function handleSort(binId) {
    const s = stateRef.current
    if (s.phase !== 'playing') return

    // Pick lowest falling bag (furthest down the chute!)
    const sortedBags = [...s.bags].sort((a, b) => b.yPct - a.yPct)
    const target = sortedBags[0]
    if (!target) return

    const binIdx = binId === 'wet' ? 18 : binId === 'dry' ? 50 : 82
    setTruckPct(binIdx)

    s.bags = s.bags.filter((b) => b.uid !== target.uid)
    if (s.bags.length === 0) {
      s.bags.push(makeFallingBag(s.nextBagId++))
    }

    if (target.bin === binId) {
      s.correctCount += 1
      const gained = 30 * s.combo
      s.score += gained
      s.combo = Math.min(8, s.combo + 1)
      playSuccess(s.combo)
      setFeedback({ isRight: true, message: `BOOM! ${target.name} → ${binId.toUpperCase()} +${gained} (x${s.combo})` })
    } else {
      s.misses += 1
      s.combo = 1
      playFail()
      missCbRef.current?.(`Wrong bin! ${target.tip}`)
      setFeedback({ isRight: false, message: `Wrong bin! ${target.tip}` })
    }

    setCorrectCount(s.correctCount)
    setMisses(s.misses)
    setCombo(s.combo)
    setScore(s.score)
    setBags([...s.bags])
  }

  useEffect(() => {
    if (phase !== 'playing') return undefined

    function onKeyDown(e) {
      if (stateRef.current.phase !== 'playing') return
      if (e.key === '1') handleSort('wet')
      else if (e.key === '2') handleSort('dry')
      else if (e.key === '3') handleSort('hazardous')
    }
    window.addEventListener('keydown', onKeyDown)

    let lastTime = performance.now()
    const id = setInterval(() => {
      const now = performance.now()
      const dt = Math.min(0.1, (now - lastTime) / 1000)
      lastTime = now

      const s = stateRef.current
      if (s.phase !== 'playing') return

      s.timeLeft = Math.max(0, s.timeLeft - dt)
      s.spawnElapsed += dt

      // Fall speed scales smoothly with combo & elapsed time!
      const fallSpeed = 23 + Math.min(18, s.correctCount * 1.4 + (ROUND_SECONDS - s.timeLeft) * 0.45)
      const nextBags = []
      let dropped = null

      for (const b of s.bags) {
        const nextY = b.yPct + fallSpeed * dt
        if (nextY >= 96) {
          dropped = b
        } else {
          nextBags.push({ ...b, yPct: nextY })
        }
      }

      if (dropped) {
        s.misses += 1
        s.combo = 1
        s.score = Math.max(0, s.score - 15)
        playFail()
        setMisses(s.misses)
        setCombo(1)
        setScore(s.score)
        setSpillFlash(true)
        setTimeout(() => setSpillFlash(false), 450)
        setFeedback({ isRight: false, message: `SPILL! Dropped ${dropped.name} (-15 pts)! Steer with 1/2/3!` })
      }

      // Keep 1-2 bags falling in non-overlapping lanes at a lively arcade pace
      const spawnCadence = Math.max(1.05, 1.8 - s.correctCount * 0.04)
      if (nextBags.length === 0 || (nextBags.length < 2 && s.spawnElapsed >= spawnCadence)) {
        s.spawnElapsed = 0
        nextBags.push(makeFallingBag(s.nextBagId++, null, nextBags[0]?.xPct ?? null))
      }

      s.bags = nextBags
      setBags(nextBags)
      setTimeLeft(Math.ceil(s.timeLeft))

      if (s.timeLeft <= 0) {
        finishRound()
      }
    }, 50)

    return () => {
      clearInterval(id)
      window.removeEventListener('keydown', onKeyDown)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  // Highlight lowest falling bag so keyboard/tap target is 100% unmistakable
  const lowestBag = bags.length
    ? [...bags].sort((a, b) => b.yPct - a.yPct)[0]
    : null

  return (
    <div className="flex min-h-[380px] flex-col justify-center bg-gradient-to-br from-amber-50 via-cream to-emerald-50 p-4 sm:p-6">
      {phase === 'intro' && (
        <div className="mx-auto max-w-lg text-center">
          <span className="inline-block -skew-x-6 rounded-lg border-2 border-ink bg-saffron px-3 py-1 text-[11px] font-black uppercase text-ink shadow-[2px_2px_0_#111]">
            Residential Colony · {city.name}
          </span>
          <h3 className="mt-3 text-3xl font-black text-emerald-india">
            Gaadiwala Aaya! 🚛
          </h3>
          <p className="mt-2 text-sm font-semibold text-ink/80">
            Household waste bags are sliding down the chute! Tap the matching{' '}
            <strong>Wet (1) / Dry (2) / Hazardous (3)</strong> bin to steer your{' '}
            <strong>Kachra Gaadi</strong> and catch them before they spill on the street!
          </p>
          <button
            type="button"
            onClick={() => {
              playClick()
              startRound()
            }}
            className="mt-6 -skew-x-6 cursor-pointer rounded-xl border-[3px] border-ink bg-emerald-500 px-8 py-3 text-base font-black uppercase text-white shadow-[5px_5px_0_#111] hover:scale-105"
          >
            Start 7 AM Catch →
          </button>
        </div>
      )}

      {phase === 'playing' && (
        <div className="mx-auto w-full max-w-xl">
          <div className="mb-2 flex items-center justify-between text-xs font-black">
            <span className="rounded-lg border-2 border-ink bg-white px-2.5 py-1 text-ink">
              ✅ {correctCount} Sorted · Score {score} · 🔥x{combo}
            </span>
            <span
              className={`rounded-lg border-2 border-ink px-2.5 py-1 ${
                timeLeft <= 6 ? 'bg-red-600 text-white animate-pulse' : 'bg-saffron text-ink'
              }`}
            >
              ⏱ {timeLeft}s left
            </span>
          </div>

          <div className="mb-3 h-2.5 w-full overflow-hidden rounded-full border-2 border-ink bg-white">
            <div
              className={`h-full transition-all duration-150 ${timeLeft <= 6 ? 'bg-red-600' : 'bg-emerald-500'}`}
              style={{ width: `${(timeLeft / ROUND_SECONDS) * 100}%` }}
            />
          </div>

          {/* Animated Falling Chute + Rolling Kachra Gaadi! */}
          <div className="relative h-48 w-full overflow-hidden rounded-2xl border-[3px] border-ink bg-gradient-to-b from-sky-100 via-amber-50 to-slate-200 shadow-[4px_4px_0_#1F2A24]">
            {/* Vertical lane guides */}
            <div className="pointer-events-none absolute inset-y-0 left-1/3 border-l-2 border-dashed border-ink/15" />
            <div className="pointer-events-none absolute inset-y-0 left-2/3 border-l-2 border-dashed border-ink/15" />

            {bags.map((bag) => {
              const isTarget = lowestBag?.uid === bag.uid
              return (
                <div
                  key={bag.uid}
                  style={{ left: `${bag.xPct}%`, top: `${bag.yPct}%` }}
                  className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-xl border-2 px-2.5 py-1 text-center transition-shadow ${
                    isTarget
                      ? 'z-10 border-ink bg-white shadow-[3px_3px_0_#111] ring-2 ring-saffron'
                      : 'border-ink/40 bg-white/85 opacity-80'
                  }`}
                >
                  <div className="text-2xl leading-none">{bag.icon}</div>
                  <div className="mt-0.5 whitespace-nowrap text-[10px] font-black text-ink">
                    {bag.name}
                  </div>
                </div>
              )
            })}

            {/* Road strip + Spill flash + Animated Kachra Gaadi hopper */}
            <div className={`absolute inset-x-0 bottom-0 h-8 border-t-2 border-ink transition-colors ${spillFlash ? 'bg-red-600' : 'bg-slate-700'}`} />
            {spillFlash && (
              <span className="pointer-events-none absolute right-3 bottom-1.5 rounded bg-red-600 px-2 py-0.5 text-[10px] font-black text-white">
                💥 SPILL -15
              </span>
            )}
            <div
              style={{ left: `${truckPct}%` }}
              className="pointer-events-none absolute bottom-1.5 -translate-x-1/2 transition-all duration-150"
            >
              <span className="inline-block rounded-lg border-2 border-ink bg-saffron px-2 py-0.5 text-sm font-black shadow-[2px_2px_0_#111]">
                🚛
              </span>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2.5">
            {BINS.map((bin) => (
              <button
                key={bin.id}
                type="button"
                onClick={() => handleSort(bin.id)}
                className={`cursor-pointer rounded-2xl border-[3px] px-2 py-3 text-center transition-transform active:scale-95 ${bin.classes}`}
              >
                <div className="text-xs font-black uppercase sm:text-sm">
                  [{bin.keyHint}] {bin.label}
                </div>
                <div className="mt-0.5 text-[10px] font-bold opacity-90">{bin.hint}</div>
              </button>
            ))}
          </div>

          {feedback && (
            <p
              className={`mt-2.5 text-center text-xs font-black ${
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
            {correctCount > 0 && score > 0 ? 'Morning Shift Complete!' : 'Too Many Spills — Try Again!'}
          </span>
          <h3 className="mt-3 text-3xl font-black text-emerald-india">
            {correctCount} Sorted · {score} pts!
          </h3>
          <p className="mt-2 text-sm font-semibold text-ink/80">
            {correctCount === 0 || score === 0
              ? `Sorted ${correctCount} with ${misses} spills (0 pts) — steer across 1/2/3 to earn XP!`
              : city.lastDecision?.type === 'kachra-gaadi'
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
