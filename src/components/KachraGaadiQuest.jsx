import { useEffect, useRef, useState } from 'react'
import { KACHRA_GAADI_ITEMS } from '../engine/cleanlinessEngine'
import {
  buildDailyKachraShareText,
  loadDailyKachraResult,
  pickDailyKachraSequence,
  saveDailyKachraResult,
} from '../engine/dailyChallenge'
import { getLocalDateKey } from '../engine/progressionEngine'
import {
  playClick,
  playFail,
  playGaadiChime,
  playSuccess,
  playUrgentTick,
} from '../services/soundEngine'

const ROUND_SECONDS = 22

const BINS = [
  {
    id: 'wet',
    lanePct: 18,
    keyHint: '1',
    label: 'Wet Waste',
    hint: 'Peels & food',
    classes: 'border-ink bg-emerald-500 text-white hover:bg-emerald-600 shadow-[3px_3px_0_#111]',
  },
  {
    id: 'dry',
    lanePct: 50,
    keyHint: '2',
    label: 'Dry Waste',
    hint: 'Plastic & paper',
    classes: 'border-ink bg-sky-500 text-white hover:bg-sky-600 shadow-[3px_3px_0_#111]',
  },
  {
    id: 'hazardous',
    lanePct: 82,
    keyHint: '3',
    label: 'Hazardous',
    hint: 'Meds, battery, glass',
    classes: 'border-ink bg-red-600 text-white hover:bg-red-700 shadow-[3px_3px_0_#111]',
  },
]

function makeFallingBag(idCounter, laneHint = null, excludeLane = null, seededSeq = null) {
  const allLanes = [18, 50, 82]
  if (Array.isArray(seededSeq) && seededSeq.length > 0) {
    const entry = seededSeq[(idCounter - 1) % seededSeq.length]
    let lane = laneHint ?? entry.lane
    if (laneHint == null && excludeLane != null && lane === excludeLane) {
      const alt = allLanes.filter((l) => l !== excludeLane)
      lane = alt[idCounter % alt.length]
    }
    return {
      uid: `bag-${idCounter}`,
      ...entry.item,
      xPct: lane,
      yPct: 4,
    }
  }
  const tpl = KACHRA_GAADI_ITEMS[Math.floor(Math.random() * KACHRA_GAADI_ITEMS.length)]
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
function KachraGaadiQuest({ city, scope = 'guest', onComplete, onMiss, onReturnHub, lastRoundInfo }) {
  const rootRef = useRef(null)
  const todayKey = getLocalDateKey()
  const [challengeMode, setChallengeMode] = useState('daily')
  const [roundMode, setRoundMode] = useState('daily')
  const [dailySaved, setDailySaved] = useState(() => loadDailyKachraResult(scope, todayKey))
  const [copied, setCopied] = useState(false)
  const [phase, setPhase] = useState('intro')
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS)
  const [bags, setBags] = useState([])
  const [selectedBagUid, setSelectedBagUid] = useState(null)
  const [correctCount, setCorrectCount] = useState(0)
  const [misses, setMisses] = useState(0)
  const [combo, setCombo] = useState(1)
  const [score, setScore] = useState(0)
  const [truckLaneIdx, setTruckLaneIdx] = useState(1)
  const [spillFlash, setSpillFlash] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const stateRef = useRef({
    phase: 'intro',
    timeLeft: ROUND_SECONDS,
    lastSec: ROUND_SECONDS,
    bags: [],
    selectedBagUid: null,
    truckLaneIdx: 1,
    correctCount: 0,
    misses: 0,
    combo: 1,
    score: 0,
    nextBagId: 1,
    spawnElapsed: 0,
    seededSeq: null,
    mode: 'daily',
    dateKey: todayKey,
  })
  const cbRef = useRef(onComplete)
  cbRef.current = onComplete
  const missCbRef = useRef(onMiss)
  missCbRef.current = onMiss
  const spillTimerRef = useRef(null)
  const copyTimerRef = useRef(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    setDailySaved(loadDailyKachraResult(scope, getLocalDateKey()))
  }, [scope])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      clearTimeout(spillTimerRef.current)
      clearTimeout(copyTimerRef.current)
    }
  }, [])

  function triggerSpillFlash() {
    clearTimeout(spillTimerRef.current)
    setSpillFlash(true)
    spillTimerRef.current = setTimeout(() => setSpillFlash(false), 450)
  }

  function startRound(modeOverride = null) {
    clearTimeout(spillTimerRef.current)
    const activeKey = getLocalDateKey()
    const savedNow = loadDailyKachraResult(scope, activeKey)
    if (savedNow) setDailySaved(savedNow)
    const requested = modeOverride || challengeMode
    const nextMode = requested === 'daily' && savedNow ? 'practice' : requested
    const seededSeq =
      nextMode === 'daily' ? pickDailyKachraSequence(KACHRA_GAADI_ITEMS, activeKey, 36) : null

    playGaadiChime()
    const first = makeFallingBag(1, seededSeq ? null : 50, null, seededSeq)
    stateRef.current = {
      phase: 'playing',
      timeLeft: ROUND_SECONDS,
      lastSec: ROUND_SECONDS,
      bags: [first],
      selectedBagUid: first.uid,
      truckLaneIdx: 1,
      correctCount: 0,
      misses: 0,
      combo: 1,
      score: 0,
      nextBagId: 2,
      spawnElapsed: 0,
      seededSeq,
      mode: nextMode,
      dateKey: activeKey,
    }
    setChallengeMode(nextMode)
    setRoundMode(nextMode)
    setCopied(false)
    setBags([first])
    setSelectedBagUid(first.uid)
    setTimeLeft(ROUND_SECONDS)
    setCorrectCount(0)
    setMisses(0)
    setCombo(1)
    setScore(0)
    setTruckLaneIdx(1)
    setSpillFlash(false)
    setFeedback(null)
    setPhase('playing')
  }

  function togglePause() {
    const s = stateRef.current
    if (s.phase === 'playing') {
      playClick()
      s.phase = 'paused'
      setPhase('paused')
    } else if (s.phase === 'paused') {
      playClick()
      s.phase = 'playing'
      setPhase('playing')
    }
  }

  function finishRound() {
    const s = stateRef.current
    if (s.phase !== 'playing') return
    s.phase = 'done'
    if (s.mode === 'daily') {
      const saved = saveDailyKachraResult(scope, s.dateKey, {
        sorted: s.correctCount,
        misses: s.misses,
        score: s.score,
      })
      if (saved && s.dateKey === getLocalDateKey()) {
        setDailySaved(saved)
      }
    }
    setPhase('done')
    cbRef.current?.(city.id, {
      correctCount: s.correctCount,
      misses: s.misses,
      score: s.score,
      totalItems: Math.max(6, s.correctCount + s.misses),
    })
  }

  function getShareString(sortedVal, missesVal, scoreVal) {
    const origin = typeof window !== 'undefined' ? window.location.origin : ''
    if (roundMode === 'daily') {
      return buildDailyKachraShareText({
        dateKey: stateRef.current.dateKey || todayKey,
        cityName: city.name,
        sorted: sortedVal,
        misses: missesVal,
        score: scoreVal,
        origin,
      })
    }
    return `Gaadiwala Aaya! · ${city.name} ${sortedVal} sorted (${scoreVal} pts)\nPlay free: ${origin}`
  }

  function handleCopyDaily(sortedVal, missesVal, scoreVal) {
    playClick()
    if (!navigator.clipboard?.writeText) return
    navigator.clipboard
      .writeText(getShareString(sortedVal, missesVal, scoreVal))
      .then(() => {
        if (!mountedRef.current) return
        setCopied(true)
        clearTimeout(copyTimerRef.current)
        copyTimerRef.current = setTimeout(() => setCopied(false), 1800)
      })
      .catch(() => {})
  }

  function pickTargetBag(s) {
    if (!s.bags.length) return null
    const explicit = s.selectedBagUid
      ? s.bags.find((b) => b.uid === s.selectedBagUid)
      : null
    if (explicit) return explicit
    return [...s.bags].sort((a, b) => b.yPct - a.yPct)[0]
  }

  function handleSelectBag(bagUid) {
    const s = stateRef.current
    if (s.phase !== 'playing') return
    playClick()
    s.selectedBagUid = bagUid
    setSelectedBagUid(bagUid)
  }

  function handleSort(binId) {
    const s = stateRef.current
    if (s.phase !== 'playing') return

    const target = pickTargetBag(s)
    if (!target) return

    const binIdx = BINS.findIndex((b) => b.id === binId)
    if (binIdx >= 0) {
      s.truckLaneIdx = binIdx
      setTruckLaneIdx(binIdx)
    }

    s.bags = s.bags.filter((b) => b.uid !== target.uid)
    if (s.bags.length === 0) {
      s.bags.push(makeFallingBag(s.nextBagId++, null, null, s.seededSeq))
    }
    const nextLowest = [...s.bags].sort((a, b) => b.yPct - a.yPct)[0]
    s.selectedBagUid = nextLowest?.uid || null
    setSelectedBagUid(s.selectedBagUid)

    if (target.bin === binId) {
      s.correctCount += 1
      const usedCombo = s.combo
      const gained = 30 * usedCombo
      s.score += gained
      s.combo = Math.min(8, usedCombo + 1)
      playSuccess(s.combo)
      setFeedback({
        isRight: true,
        message: `BOOM! ${target.name} → ${binId.toUpperCase()} +${gained} (x${usedCombo})`,
      })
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
    if (phase !== 'playing' && phase !== 'paused' && phase !== 'done') return undefined

    function onKeyDown(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (
        document.querySelector('[role="dialog"]') ||
        e.target?.closest?.('input, textarea, select, [contenteditable="true"]')
      ) {
        return
      }
      if (e.repeat) return
      const k = e.key.toLowerCase()
      if (k === 'p' || e.key === 'Escape') {
        if (stateRef.current.phase === 'playing' || stateRef.current.phase === 'paused') {
          e.preventDefault()
          togglePause()
        }
        return
      }
      if (
        stateRef.current.phase === 'done' &&
        (e.key === ' ' || e.key === 'Enter') &&
        !e.target?.closest?.('button, a, [role="tab"]')
      ) {
        e.preventDefault()
        startRound('practice')
        return
      }
      if (stateRef.current.phase !== 'playing') return
      if (k === '1') handleSort('wet')
      else if (k === '2') handleSort('dry')
      else if (k === '3') handleSort('hazardous')
      else if (e.key === 'ArrowLeft' || k === 'a') {
        e.preventDefault()
        stateRef.current.truckLaneIdx = Math.max(0, stateRef.current.truckLaneIdx - 1)
        setTruckLaneIdx(stateRef.current.truckLaneIdx)
      } else if (e.key === 'ArrowRight' || k === 'd') {
        e.preventDefault()
        stateRef.current.truckLaneIdx = Math.min(2, stateRef.current.truckLaneIdx + 1)
        setTruckLaneIdx(stateRef.current.truckLaneIdx)
      } else if (e.key === ' ' || e.key === 'Enter') {
        if (!rootRef.current?.contains(e.target) && e.target?.closest?.('button, a, [role="tab"]')) {
          return
        }
        e.preventDefault()
        const activeBin = BINS[stateRef.current.truckLaneIdx]?.id || 'dry'
        handleSort(activeBin)
      }
    }
    window.addEventListener('keydown', onKeyDown)

    if (phase !== 'playing') {
      return () => window.removeEventListener('keydown', onKeyDown)
    }

    let rafId = 0
    let lastTime = performance.now()
    function frame(now) {
      const s = stateRef.current
      if (s.phase !== 'playing') return
      rafId = requestAnimationFrame(frame)

      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now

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
        triggerSpillFlash()
        missCbRef.current?.(`SPILL! Dropped ${dropped.name} (-15 pts)!`)
        setFeedback({ isRight: false, message: `SPILL! Dropped ${dropped.name} (-15 pts)! Steer with 1/2/3!` })
      }

      // Keep 1-2 bags falling in non-overlapping lanes at a lively arcade pace
      const spawnCadence = Math.max(1.05, 1.8 - s.correctCount * 0.04)
      if (nextBags.length === 0 || (nextBags.length < 2 && s.spawnElapsed >= spawnCadence)) {
        s.spawnElapsed = 0
        nextBags.push(makeFallingBag(s.nextBagId++, null, nextBags[0]?.xPct ?? null, s.seededSeq))
      }

      s.bags = nextBags
      const activeStillPresent = nextBags.some((b) => b.uid === s.selectedBagUid)
      if (!activeStillPresent) {
        const lowest = [...nextBags].sort((a, b) => b.yPct - a.yPct)[0]
        s.selectedBagUid = lowest?.uid || null
        setSelectedBagUid(s.selectedBagUid)
      }
      setBags(nextBags)

      const ceilSec = Math.ceil(s.timeLeft)
      if (ceilSec !== s.lastSec) {
        s.lastSec = ceilSec
        setTimeLeft(ceilSec)
        if (ceilSec <= 5 && ceilSec > 0) playUrgentTick()
      }

      if (s.timeLeft <= 0) {
        finishRound()
      }
    }

    rafId = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('keydown', onKeyDown)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  // Highlight active target bag (clicked bag or lowest falling bag)
  const targetBag = selectedBagUid && bags.some((b) => b.uid === selectedBagUid)
    ? bags.find((b) => b.uid === selectedBagUid)
    : bags.length
      ? [...bags].sort((a, b) => b.yPct - a.yPct)[0]
      : null
  const activeDailySaved = dailySaved?.dateKey === todayKey ? dailySaved : null
  const truckPct = BINS[truckLaneIdx]?.lanePct ?? 50

  return (
    <div
      ref={rootRef}
      className="relative flex min-h-[380px] flex-col justify-center bg-gradient-to-br from-amber-50 via-cream to-emerald-50 p-4 sm:p-6"
    >
      {phase === 'intro' && (
        <div className="mx-auto max-w-lg text-center">
          <span className="inline-block -skew-x-6 rounded-lg border-2 border-ink bg-saffron px-3 py-1 text-[11px] font-black uppercase text-ink shadow-[2px_2px_0_#111]">
            Residential Colony · {city.name}
          </span>
          <h3 className="mt-3 text-3xl font-black text-emerald-india">
            Gaadiwala Aaya! 🚛
          </h3>
          <div className="mt-3 inline-flex rounded-xl border-2 border-ink bg-white p-1 text-xs font-black shadow-[2px_2px_0_#111]">
            <button
              type="button"
              onClick={() => {
                playClick()
                setChallengeMode('daily')
              }}
              className={`cursor-pointer rounded-lg px-3 py-1 transition-colors ${
                challengeMode === 'daily' ? 'bg-saffron text-ink' : 'text-ink/70 hover:bg-cream'
              }`}
            >
              📅 Daily Rush{activeDailySaved ? ' ✓' : ''}
            </button>
            <button
              type="button"
              onClick={() => {
                playClick()
                setChallengeMode('practice')
              }}
              className={`cursor-pointer rounded-lg px-3 py-1 transition-colors ${
                challengeMode === 'practice' ? 'bg-emerald-500 text-white' : 'text-ink/70 hover:bg-cream'
              }`}
            >
              🎲 Practice
            </button>
          </div>
          {challengeMode === 'daily' && activeDailySaved ? (
            <div className="mt-4 rounded-2xl border-2 border-ink bg-white p-4 shadow-[4px_4px_0_#1F2A24]">
              <p className="text-xs font-black uppercase text-emerald-india">
                📅 Today’s Daily Rush Complete · {activeDailySaved.sorted} Sorted ({activeDailySaved.score} pts)
              </p>
              <div className="mt-2.5 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyDaily(activeDailySaved.sorted, activeDailySaved.misses, activeDailySaved.score)}
                  className="sbq-btn-juice cursor-pointer rounded-lg border-2 border-ink bg-saffron px-3 py-1 text-xs font-black text-ink shadow-[2px_2px_0_#111]"
                >
                  {copied ? 'Copied! ✓' : '📋 Copy Daily Score'}
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(getShareString(activeDailySaved.sorted, activeDailySaved.misses, activeDailySaved.score))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sbq-btn-juice rounded-lg border-2 border-ink bg-emerald-500 px-3 py-1 text-xs font-black text-white shadow-[2px_2px_0_#111]"
                >
                  WhatsApp Rush
                </a>
              </div>
              <button
                type="button"
                onClick={() => startRound('practice')}
                className="sbq-btn-juice mt-3 -skew-x-6 cursor-pointer rounded-xl border-[3px] border-ink bg-emerald-500 px-6 py-2.5 text-sm font-black uppercase text-white shadow-[4px_4px_0_#111]"
              >
                Play Endless Practice →
              </button>
            </div>
          ) : (
            <>
              <p className="mt-2 text-sm font-semibold text-ink/80">
                {challengeMode === 'daily'
                  ? `Same 7 AM bag sequence nationwide (${todayKey})! `
                  : ''}
                Tap <strong>Wet (1) / Dry (2) / Hazardous (3)</strong> to steer your{' '}
                <strong>Kachra Gaadi</strong> and catch them before they spill!
              </p>
              <button
                type="button"
                onClick={() => startRound(challengeMode)}
                className="sbq-btn-juice mt-5 -skew-x-6 cursor-pointer rounded-xl border-[3px] border-ink bg-emerald-500 px-8 py-3 text-base font-black uppercase text-white shadow-[5px_5px_0_#111]"
              >
                {challengeMode === 'daily' ? 'Start Daily Rush →' : 'Start 7 AM Catch →'}
              </button>
            </>
          )}
        </div>
      )}

      {phase === 'playing' && (
        <div className="mx-auto w-full max-w-xl">
          <div className="mb-2 flex items-center justify-between gap-2 text-xs font-black">
            <span className="rounded-lg border-2 border-ink bg-white px-2.5 py-1 text-ink">
              ✅ {correctCount} Sorted · Score {score} · 🔥x{combo}
            </span>
            <div className="flex items-center gap-1.5">
              <span
                className={`rounded-lg border-2 border-ink px-2.5 py-1 ${
                  timeLeft <= 6 ? 'bg-red-600 text-white animate-pulse' : 'bg-saffron text-ink'
                }`}
              >
                ⏱ {timeLeft}s left
              </span>
              <button
                type="button"
                onClick={togglePause}
                className="cursor-pointer rounded-lg border-2 border-ink bg-white px-2.5 py-1 text-ink hover:bg-cream"
                aria-label="Pause shift"
              >
                ⏸
              </button>
            </div>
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
              const isTarget = targetBag?.uid === bag.uid
              return (
                <button
                  key={bag.uid}
                  type="button"
                  onClick={() => handleSelectBag(bag.uid)}
                  style={{ left: `${bag.xPct}%`, top: `${bag.yPct}%` }}
                  className={`cursor-pointer absolute -translate-x-1/2 -translate-y-1/2 rounded-xl border-2 px-2.5 py-1 text-center transition-shadow ${
                    isTarget
                      ? 'z-10 border-ink bg-white shadow-[3px_3px_0_#111] ring-2 ring-saffron'
                      : 'border-ink/40 bg-white/85 opacity-85 hover:opacity-100'
                  }`}
                >
                  <div className="text-2xl leading-none">{bag.icon}</div>
                  <div className="mt-0.5 whitespace-nowrap text-[10px] font-black text-ink">
                    {bag.name}
                  </div>
                </button>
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

      {phase === 'paused' && (
        <div className="mx-auto max-w-md text-center">
          <span className="inline-block -skew-x-6 rounded-lg border-2 border-ink bg-amber-300 px-4 py-1 text-xs font-black uppercase text-ink">
            Shift Paused
          </span>
          <h3 className="mt-3 text-3xl font-black text-emerald-india">Gaadiwala Aaya! ⏸</h3>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={togglePause}
              className="cursor-pointer rounded-xl border-[3px] border-ink bg-emerald-500 px-6 py-2 text-sm font-black uppercase text-white shadow-[4px_4px_0_#111]"
            >
              Resume (P) ▶
            </button>
            <button
              type="button"
              onClick={() => startRound(roundMode)}
              className="sbq-btn-juice cursor-pointer rounded-xl border-[3px] border-ink bg-saffron px-5 py-2 text-sm font-black uppercase text-ink shadow-[4px_4px_0_#111]"
            >
              Restart ↻
            </button>
            {onReturnHub && (
              <button
                type="button"
                onClick={onReturnHub}
                className="cursor-pointer rounded-xl border-[3px] border-ink bg-white px-5 py-2 text-sm font-black uppercase text-ink shadow-[4px_4px_0_#111]"
              >
                Mera Shehar 3D 🏙️
              </button>
            )}
          </div>
        </div>
      )}

      {phase === 'done' && (
        <div className="mx-auto max-w-md text-center">
          <span className="inline-block -skew-x-6 rounded-lg border-2 border-ink bg-saffron px-4 py-1 text-xs font-black uppercase text-ink">
            {roundMode === 'daily'
              ? `📅 Daily Rush · ${stateRef.current.dateKey || todayKey}`
              : correctCount > 0 && score > 0
                ? 'Morning Shift Complete!'
                : 'Too Many Spills — Try Again!'}
          </span>
          <h3 className="mt-3 text-3xl font-black text-emerald-india">
            {correctCount} Sorted · {score} pts!
          </h3>
          {roundMode === 'daily' && (
            <div className="mt-2.5 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => handleCopyDaily(correctCount, misses, score)}
                className="sbq-btn-juice cursor-pointer rounded-lg border-2 border-ink bg-saffron px-3 py-1 text-xs font-black text-ink shadow-[2px_2px_0_#111]"
              >
                {copied ? 'Copied! ✓' : '📋 Copy Daily Score'}
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(getShareString(correctCount, misses, score))}`}
                target="_blank"
                rel="noopener noreferrer"
                className="sbq-btn-juice rounded-lg border-2 border-ink bg-emerald-500 px-3 py-1 text-xs font-black text-white shadow-[2px_2px_0_#111]"
              >
                WhatsApp Rush
              </a>
            </div>
          )}
          <p className="mt-2 text-sm font-semibold text-ink/80">
            {correctCount === 0 || score === 0
              ? `Sorted ${correctCount} with ${misses} spills (0 pts) — steer across 1/2/3 to earn XP!`
              : city.lastDecision?.type === 'kachra-gaadi'
                ? city.lastDecision.outcome
                : 'XP and Colony Cleanliness updated live!'}
            {lastRoundInfo?.gameId === 'kachra' && lastRoundInfo.xpEarned > 0
              ? ` (+${lastRoundInfo.xpEarned} XP${lastRoundInfo.streak >= 2 ? ` · 🔥x${lastRoundInfo.streak}` : ''})`
              : ''}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => startRound('practice')}
              className="sbq-btn-juice -skew-x-6 cursor-pointer rounded-xl border-[3px] border-ink bg-emerald-500 px-7 py-2.5 text-sm font-black uppercase text-white shadow-[4px_4px_0_#111]"
            >
              {roundMode === 'daily' ? 'Practice Mix ↻' : 'Play Again (Space) ↻'}
            </button>
            {onReturnHub && (
              <button
                type="button"
                onClick={onReturnHub}
                className="-skew-x-6 cursor-pointer rounded-xl border-[3px] border-ink bg-white px-6 py-2.5 text-sm font-black uppercase text-ink shadow-[4px_4px_0_#111] hover:scale-105"
              >
                Mera Shehar 3D 🏙️
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default KachraGaadiQuest
