import { useEffect, useRef, useState } from 'react'
import { NALA_BLITZ_DRAINS, NALA_CLEAR_THRESHOLD } from '../engine/cleanlinessEngine'
import { playClick, playFail, playSplash, playUrgentTick } from '../services/soundEngine'

const ROUND_SECONDS = 20

// Fast real-time Monsoon Surge Arcade Game with animated rain, street flood meter & 40% clear markers!
function NalaBlitzQuest({ city, onComplete, onReturnHub, lastRoundInfo }) {
  const [phase, setPhase] = useState('intro')
  const [drains, setDrains] = useState(() => NALA_BLITZ_DRAINS.map((d) => ({ ...d })))
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS)
  const [blasts, setBlasts] = useState(0)
  const [floodDamage, setFloodDamage] = useState(0)
  const [streetFlooded, setStreetFlooded] = useState(false)
  const [thunderFlash, setThunderFlash] = useState(false)
  const [recentBlastId, setRecentBlastId] = useState(null)

  const stateRef = useRef({
    phase: 'intro',
    drains: NALA_BLITZ_DRAINS.map((d) => ({ ...d })),
    timeLeft: ROUND_SECONDS,
    blasts: 0,
    floodDamage: 0,
  })
  const cbRef = useRef(onComplete)
  cbRef.current = onComplete
  const blastTimerRef = useRef(null)
  const thunderTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      clearTimeout(blastTimerRef.current)
      clearTimeout(thunderTimerRef.current)
    }
  }, [])

  function triggerThunder() {
    clearTimeout(thunderTimerRef.current)
    setThunderFlash(true)
    thunderTimerRef.current = setTimeout(() => setThunderFlash(false), 180)
  }

  function startBlitz() {
    playSplash()
    clearTimeout(blastTimerRef.current)
    clearTimeout(thunderTimerRef.current)
    const initialDrains = NALA_BLITZ_DRAINS.map((d) => ({ ...d }))
    stateRef.current = {
      phase: 'playing',
      drains: initialDrains,
      timeLeft: ROUND_SECONDS,
      blasts: 0,
      floodDamage: 0,
    }
    setDrains(initialDrains)
    setTimeLeft(ROUND_SECONDS)
    setBlasts(0)
    setFloodDamage(0)
    setStreetFlooded(false)
    setThunderFlash(false)
    setRecentBlastId(null)
    setPhase('playing')
  }

  function finishBlitz(isStreetFlooded = false) {
    const s = stateRef.current
    if (s.phase !== 'playing') return
    s.phase = 'done'
    const clearedCount = isStreetFlooded
      ? 0
      : s.drains.filter((d) => d.blockage <= NALA_CLEAR_THRESHOLD).length
    setStreetFlooded(isStreetFlooded)
    setPhase('done')
    if (isStreetFlooded) playFail()
    cbRef.current?.(city.id, {
      clearedCount,
      totalDrains: s.drains.length,
      blasts: s.blasts,
      streetFlooded: isStreetFlooded,
    })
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

  useEffect(() => {
    if (phase !== 'playing' && phase !== 'paused' && phase !== 'done') return undefined
    function onKeyDown(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      if (
        document.querySelector('[role="dialog"]') ||
        e.target?.closest?.('input, textarea, select, [contenteditable="true"]')
      ) {
        return
      }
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
        startBlitz()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    if (phase !== 'playing') {
      return () => window.removeEventListener('keydown', onKeyDown)
    }

    const tick = setInterval(() => {
      const s = stateRef.current
      if (s.phase !== 'playing') return

      s.timeLeft = s.timeLeft <= 0.5 ? 0 : Number((s.timeLeft - 0.5).toFixed(1))

      if (s.timeLeft > 0) {
        if (s.timeLeft <= 5 && Number.isInteger(s.timeLeft)) {
          playUrgentTick()
        }
        const overflowCount = s.drains.filter((d) => d.blockage >= 95).length
        const spillPenalty = overflowCount > 0 ? overflowCount * 2 : 0
        s.drains = s.drains.map((d) => ({
          ...d,
          blockage: Math.min(100, d.blockage + 2 + Math.floor(Math.random() * 5) + spillPenalty),
        }))

        if (overflowCount > 0) {
          s.floodDamage = Math.min(100, s.floodDamage + overflowCount * 5)
          if (overflowCount >= 2 || s.floodDamage >= 75) {
            triggerThunder()
          }
        }
        setDrains(s.drains)
        setFloodDamage(s.floodDamage)
        setTimeLeft(s.timeLeft)

        if (s.floodDamage >= 100) {
          finishBlitz(true)
        }
      } else {
        setTimeLeft(0)
        finishBlitz(false)
      }
    }, 500)

    return () => {
      clearInterval(tick)
      window.removeEventListener('keydown', onKeyDown)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  function handleBlastDrain(id) {
    const s = stateRef.current
    if (s.phase !== 'playing') return
    playSplash()
    s.blasts += 1
    s.floodDamage = Math.max(0, s.floodDamage - 3)
    s.drains = s.drains.map((d) =>
      d.id === id ? { ...d, blockage: Math.max(0, d.blockage - 28) } : d,
    )
    setBlasts(s.blasts)
    setFloodDamage(s.floodDamage)
    setDrains(s.drains)
    setRecentBlastId(id)
    clearTimeout(blastTimerRef.current)
    blastTimerRef.current = setTimeout(() => setRecentBlastId(null), 350)
  }

  const clearedCount = drains.filter((d) => d.blockage <= NALA_CLEAR_THRESHOLD).length
  const avgBlockage = Math.round(drains.reduce((sum, d) => sum + d.blockage, 0) / drains.length)

  return (
    <div className="relative flex min-h-[380px] flex-col justify-center overflow-hidden bg-gradient-to-br from-sky-900 via-slate-900 to-emerald-950 p-5 text-white sm:p-6">
      {/* Animated Monsoon Rain, Thunder Flash & Rising Flood-Water Layer */}
      {phase === 'playing' && (
        <>
          <div
            className="sbq-rain-fall pointer-events-none absolute -inset-6 opacity-35"
            style={{
              backgroundImage:
                'repeating-linear-gradient(112deg, transparent, transparent 16px, rgba(186,230,253,0.5) 16px, rgba(186,230,253,0.5) 18px)',
            }}
          />
          {thunderFlash && (
            <div className="pointer-events-none absolute inset-0 bg-sky-100/25 transition-opacity" />
          )}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-sky-500/40 to-cyan-400/10 transition-all duration-300"
            style={{ height: `${Math.max(8, Math.round(Math.max(avgBlockage * 0.4, floodDamage * 0.55)))}%` }}
          />
        </>
      )}

      {phase === 'intro' && (
        <div className="relative z-10 mx-auto max-w-lg text-center">
          <span className="inline-block -skew-x-6 rounded-lg border-2 border-ink bg-sky-300 px-3 py-1 text-[11px] font-black uppercase text-ink shadow-[2px_2px_0_#111]">
            Drains &amp; Riverfront · {city.name}
          </span>
          <h3 className="mt-3 text-3xl font-black text-white">
            Nala Safai Rush 🌊
          </h3>
          <p className="mt-2 text-sm font-semibold text-sky-100">
            Monsoon rain is flooding all 4 storm drains in real time! Don’t let drains overflow
            at <strong>95%+</strong> or Street Flood Damage will hit 100%! Rapidly{' '}
            <strong>click/tap clogged drains</strong> past the{' '}
            <strong>{NALA_CLEAR_THRESHOLD}% dashed Clear Line</strong> for{' '}
            <strong>{ROUND_SECONDS}s</strong>!
          </p>
          <button
            type="button"
            onClick={startBlitz}
            className="mt-6 -skew-x-6 cursor-pointer rounded-xl border-[3px] border-ink bg-sky-400 px-8 py-3 text-base font-black uppercase text-ink shadow-[5px_5px_0_#111] hover:scale-105"
          >
            Start Drain Blitz →
          </button>
        </div>
      )}

      {phase === 'playing' && (
        <div className="relative z-10 mx-auto w-full max-w-xl">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs font-black">
            <span className="rounded-lg border-2 border-ink bg-white px-3 py-1 text-ink">
              Clear: {clearedCount}/{drains.length} · Blasts: {blasts}
            </span>
            <span
              className={`rounded-lg border-2 border-ink px-3 py-1 ${
                floodDamage >= 70 ? 'bg-red-600 text-white animate-pulse' : 'bg-sky-300 text-ink'
              }`}
            >
              🌊 Street Flood: {floodDamage}%
            </span>
            <div className="flex items-center gap-1.5">
              <span
                className={`rounded-lg border-2 border-ink px-3 py-1 ${
                  timeLeft <= 5 ? 'bg-red-600 text-white animate-pulse' : 'bg-saffron text-ink'
                }`}
              >
                ⏱ {Math.ceil(timeLeft)}s left
              </span>
              <button
                type="button"
                onClick={togglePause}
                className="cursor-pointer rounded-lg border-2 border-ink bg-white px-2.5 py-1 text-ink hover:bg-cream"
                aria-label="Pause drain blitz"
              >
                ⏸
              </button>
            </div>
          </div>

          <div className="mb-3 h-2 w-full overflow-hidden rounded-full border-2 border-ink bg-slate-950/60">
            <div
              className={`h-full transition-all duration-200 ${floodDamage >= 70 ? 'bg-red-500' : 'bg-cyan-400'}`}
              style={{ width: `${floodDamage}%` }}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {drains.map((drain) => {
              const isClear = drain.blockage <= NALA_CLEAR_THRESHOLD
              const isOverflow = drain.blockage >= 95
              const isCritical = drain.blockage >= 75
              const isBlasted = recentBlastId === drain.id
              return (
                <button
                  key={drain.id}
                  type="button"
                  onClick={() => handleBlastDrain(drain.id)}
                  className={`relative cursor-pointer rounded-2xl border-[3px] border-ink p-4 text-left transition-transform active:scale-95 ${
                    isClear
                      ? 'bg-emerald-500 text-white shadow-[4px_4px_0_#111]'
                      : isCritical
                        ? 'bg-red-600 text-white shadow-[4px_4px_0_#111]'
                        : 'bg-amber-400 text-ink shadow-[4px_4px_0_#111]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-sm font-black">
                    <span>{drain.name}</span>
                    <span>
                      {isOverflow ? '🚨 OVERFLOW' : isClear ? '✓ CLEAR' : `${drain.blockage}%`}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] font-bold opacity-95">
                    {isClear
                      ? '✓ Under 40% — watch rain refill!'
                      : isOverflow
                        ? 'OVERFLOWING! Tap fast to stop street flood!'
                        : `${drain.debris} · TAP TO SUCTION BLAST!`}
                    {isBlasted ? ' 💦 -28%!' : ''}
                  </p>
                  <div className="relative mt-2 h-3.5 w-full overflow-hidden rounded-full border-2 border-ink bg-white/85">
                    <div
                      className={`h-full transition-all duration-150 ${
                        isClear ? 'bg-emerald-800' : isCritical ? 'bg-red-900' : 'bg-orange-700'
                      }`}
                      style={{ width: `${drain.blockage}%` }}
                    />
                    {/* Clear 40% threshold tick mark */}
                    <div
                      className="pointer-events-none absolute inset-y-0 border-l-2 border-dashed border-ink"
                      style={{ left: `${NALA_CLEAR_THRESHOLD}%` }}
                      title={`${NALA_CLEAR_THRESHOLD}% Clear Line`}
                    />
                  </div>
                </button>
              )
            })}
          </div>
          <p className="mt-2.5 text-center text-[10px] font-bold text-sky-200">
            Dashed line = {NALA_CLEAR_THRESHOLD}% Clear Threshold — stop drains overflowing at 95%+!
          </p>
        </div>
      )}

      {phase === 'paused' && (
        <div className="relative z-10 mx-auto max-w-md text-center">
          <span className="inline-block -skew-x-6 rounded-lg border-2 border-ink bg-amber-300 px-4 py-1 text-xs font-black uppercase text-ink">
            Blitz Paused
          </span>
          <h3 className="mt-3 text-3xl font-black text-white">Nala Safai Rush ⏸</h3>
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
              onClick={startBlitz}
              className="cursor-pointer rounded-xl border-[3px] border-ink bg-sky-400 px-5 py-2 text-sm font-black uppercase text-ink shadow-[4px_4px_0_#111]"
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
        <div className="relative z-10 mx-auto max-w-md text-center">
          <span className="inline-block -skew-x-6 rounded-lg border-2 border-ink bg-saffron px-4 py-1 text-xs font-black uppercase text-ink">
            {streetFlooded
              ? '🌊 Street Flooded — Shift Failed!'
              : clearedCount > 0
                ? 'Cloudburst Survived!'
                : '0 Drains Clear — Try Again!'}
          </span>
          <h3 className="mt-3 text-3xl font-black text-white">
            {streetFlooded ? 'Street Flooded (0 XP)' : `${clearedCount}/${drains.length} Drains Clear!`}
          </h3>
          <p className="mt-2 text-sm font-semibold text-sky-100">
            {streetFlooded
              ? 'Drains stayed overflowing at 95%+! Blast clogged drains early next shift.'
              : clearedCount === 0
                ? `Total suction blasts: ${blasts} — tap below 40% at the whistle to earn XP!`
                : `Total suction blasts: ${blasts} — Drains zone & city XP updated live!`}
            {lastRoundInfo?.gameId === 'nala' && lastRoundInfo.xpEarned > 0
              ? ` (+${lastRoundInfo.xpEarned} XP${lastRoundInfo.streak >= 2 ? ` · 🔥x${lastRoundInfo.streak}` : ''})`
              : ''}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={startBlitz}
              className="-skew-x-6 cursor-pointer rounded-xl border-[3px] border-ink bg-sky-400 px-7 py-2.5 text-sm font-black uppercase text-ink shadow-[4px_4px_0_#111] hover:scale-105"
            >
              Blitz Again (Space) ↻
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

export default NalaBlitzQuest
