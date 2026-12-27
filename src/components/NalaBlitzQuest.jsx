import { useEffect, useState } from 'react'
import { NALA_BLITZ_DRAINS, NALA_CLEAR_THRESHOLD } from '../engine/cleanlinessEngine'
import { playDholCelebration, playSplash } from '../services/soundEngine'

const ROUND_SECONDS = 20

// Fast real-time Monsoon Surge Arcade Game with rain streaks, flood meter & 40% clear markers!
function NalaBlitzQuest({ city, onComplete }) {
  const [phase, setPhase] = useState('intro')
  const [drains, setDrains] = useState(() => NALA_BLITZ_DRAINS.map((d) => ({ ...d })))
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS)
  const [blasts, setBlasts] = useState(0)
  const [recentBlastId, setRecentBlastId] = useState(null)

  function startBlitz() {
    playSplash()
    setDrains(NALA_BLITZ_DRAINS.map((d) => ({ ...d })))
    setTimeLeft(ROUND_SECONDS)
    setBlasts(0)
    setRecentBlastId(null)
    setPhase('playing')
  }

  useEffect(() => {
    if (phase !== 'playing') return undefined
    let remaining = ROUND_SECONDS
    const tick = setInterval(() => {
      remaining = remaining <= 0.5 ? 0 : Number((remaining - 0.5).toFixed(1))
      setTimeLeft(remaining)
      if (remaining > 0) {
        setDrains((dPrev) =>
          dPrev.map((d) => ({
            ...d,
            blockage: Math.min(100, d.blockage + (2 + Math.floor(Math.random() * 5))),
          })),
        )
      }
    }, 500)

    return () => clearInterval(tick)
  }, [phase])

  useEffect(() => {
    if (phase === 'playing' && timeLeft === 0) {
      const clearedCount = drains.filter((d) => d.blockage <= NALA_CLEAR_THRESHOLD).length
      setPhase('done')
      if (clearedCount >= 3) playDholCelebration()
      onComplete(city.id, {
        clearedCount,
        totalDrains: drains.length,
        blasts,
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, phase])

  function handleBlastDrain(id) {
    if (phase !== 'playing') return
    playSplash()
    setBlasts((b) => b + 1)
    setRecentBlastId(id)
    setDrains((prev) =>
      prev.map((d) =>
        d.id === id ? { ...d, blockage: Math.max(0, d.blockage - 28) } : d,
      ),
    )
  }

  const clearedCount = drains.filter((d) => d.blockage <= NALA_CLEAR_THRESHOLD).length
  const avgBlockage = Math.round(drains.reduce((sum, d) => sum + d.blockage, 0) / drains.length)

  return (
    <div className="relative flex min-h-[380px] flex-col justify-center overflow-hidden bg-gradient-to-br from-sky-900 via-slate-900 to-emerald-950 p-5 text-white sm:p-6">
      {/* Animated Monsoon Rain & Rising Flood-Water Layer */}
      {phase === 'playing' && (
        <>
          <div
            className="pointer-events-none absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                'repeating-linear-gradient(112deg, transparent, transparent 16px, rgba(186,230,253,0.45) 16px, rgba(186,230,253,0.45) 18px)',
            }}
          />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-sky-500/35 to-cyan-400/10 transition-all duration-300"
            style={{ height: `${Math.max(8, Math.round(avgBlockage * 0.45))}%` }}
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
            Monsoon rain is flooding all 4 storm drains in real time! Rapidly{' '}
            <strong>click/tap clogged drains</strong> to pull every meter past the{' '}
            <strong>{NALA_CLEAR_THRESHOLD}% dashed Clear Line</strong> before the{' '}
            <strong>{ROUND_SECONDS}s</strong> cloudburst peaks!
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
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-black">
            <span className="rounded-lg border-2 border-ink bg-white px-3 py-1 text-ink">
              Clear: {clearedCount}/{drains.length} · Blasts: {blasts} · Flood {avgBlockage}%
            </span>
            <span
              className={`rounded-lg border-2 border-ink px-3 py-1 ${
                timeLeft <= 5 ? 'bg-red-600 text-white animate-pulse' : 'bg-saffron text-ink'
              }`}
            >
              ⏱ {Math.ceil(timeLeft)}s until Peak Rain!
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {drains.map((drain) => {
              const isClear = drain.blockage <= NALA_CLEAR_THRESHOLD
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
                    <span>{isClear ? '✓ CLEAR' : `${drain.blockage}%`}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] font-bold opacity-95">
                    {isClear
                      ? '✓ Under 40% — watch rain refill!'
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
            Dashed line = {NALA_CLEAR_THRESHOLD}% Clear Threshold — keep all 4 left of the line when time hits 0!
          </p>
        </div>
      )}

      {phase === 'done' && (
        <div className="relative z-10 mx-auto max-w-md text-center">
          <span className="inline-block -skew-x-6 rounded-lg border-2 border-ink bg-saffron px-4 py-1 text-xs font-black uppercase text-ink">
            {clearedCount > 0 ? 'Cloudburst Survived!' : '0 Drains Clear — Try Again!'}
          </span>
          <h3 className="mt-3 text-3xl font-black text-white">
            {clearedCount}/{drains.length} Drains Clear!
          </h3>
          <p className="mt-2 text-sm font-semibold text-sky-100">
            {clearedCount === 0
              ? `Total suction blasts: ${blasts} — tap below 40% at the whistle to earn XP!`
              : `Total suction blasts: ${blasts} — Drains zone & city XP updated live!`}
          </p>
          <button
            type="button"
            onClick={startBlitz}
            className="mt-5 -skew-x-6 cursor-pointer rounded-xl border-[3px] border-ink bg-sky-400 px-7 py-2.5 text-sm font-black uppercase text-ink shadow-[4px_4px_0_#111] hover:scale-105"
          >
            Blitz Again ↻
          </button>
        </div>
      )}
    </div>
  )
}

export default NalaBlitzQuest
