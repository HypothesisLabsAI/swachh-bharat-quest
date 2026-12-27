import { useState } from 'react'
import {
  NALA_BLITZ_ACTIONS,
  NALA_BLITZ_DRAINS,
  NALA_CLEAR_THRESHOLD,
  NALA_MAX_SHIFTS,
} from '../engine/cleanlinessEngine'

function getRiskMeta(blockage) {
  if (blockage <= NALA_CLEAR_THRESHOLD) {
    return {
      label: 'Clear',
      badge: 'bg-emerald-india/15 text-emerald-india',
      bar: 'bg-emerald-india',
    }
  }
  if (blockage >= 80) {
    return {
      label: 'Critical',
      badge: 'bg-red-100 text-red-700',
      bar: 'bg-red-600',
    }
  }
  if (blockage >= 65) {
    return {
      label: 'High',
      badge: 'bg-orange-100 text-orange-700',
      bar: 'bg-orange-600',
    }
  }
  return {
    label: 'Medium',
    badge: 'bg-saffron/20 text-saffron-deep',
    bar: 'bg-saffron-deep',
  }
}

function createInitialDrains() {
  return NALA_BLITZ_DRAINS.map((drain) => ({
    ...drain,
    hasMesh: false,
  }))
}

function NalaBlitzQuest({ city, onComplete }) {
  const [drains, setDrains] = useState(createInitialDrains)
  const [selectedDrainId, setSelectedDrainId] = useState(
    NALA_BLITZ_DRAINS[0].id,
  )
  const [shiftsUsed, setShiftsUsed] = useState(0)
  const [spentLakhs, setSpentLakhs] = useState(0)
  const [waterBonus, setWaterBonus] = useState(0)
  const [phase, setPhase] = useState('playing') // 'playing' | 'done'
  const [lastLog, setLastLog] = useState('')

  const remainingBudget =
    phase === 'done'
      ? city.stats.budgetLakhs
      : Math.max(0, city.stats.budgetLakhs - spentLakhs)
  const clearedCount = drains.filter(
    (d) => d.blockage <= NALA_CLEAR_THRESHOLD,
  ).length
  const shiftsLeft = NALA_MAX_SHIFTS - shiftsUsed

  function finishBlitz(finalDrains, finalSpent, finalBonus) {
    const finalCleared = finalDrains.filter(
      (d) => d.blockage <= NALA_CLEAR_THRESHOLD,
    ).length
    setPhase('done')
    onComplete(city.id, {
      clearedCount: finalCleared,
      totalDrains: finalDrains.length,
      spentLakhs: finalSpent,
      waterBonus: finalBonus,
    })
  }

  function handleApplyAction(action) {
    if (phase !== 'playing' || shiftsLeft <= 0) return
    if (remainingBudget < action.costLakhs) return

    const targetDrain = drains.find((d) => d.id === selectedDrainId)
    if (!targetDrain) return

    const nextBlockage = Math.max(0, targetDrain.blockage - action.clearAmount)
    const nextDrains = drains.map((d) =>
      d.id === targetDrain.id
        ? {
            ...d,
            blockage: nextBlockage,
            hasMesh: d.hasMesh || action.id === 'mesh-guard',
          }
        : d,
    )

    const nextShifts = shiftsUsed + 1
    const nextSpent = spentLakhs + action.costLakhs
    const nextBonus = waterBonus + action.waterBonus

    setDrains(nextDrains)
    setShiftsUsed(nextShifts)
    setSpentLakhs(nextSpent)
    setWaterBonus(nextBonus)
    setLastLog(
      `${action.icon} ${action.label} cleared ${targetDrain.name} to ${nextBlockage}% blockage.`,
    )

    // Auto-select the next clogged drain so players can move swiftly.
    const nextClogged = nextDrains.find(
      (d) => d.blockage > NALA_CLEAR_THRESHOLD && d.id !== targetDrain.id,
    )
    if (nextClogged) {
      setSelectedDrainId(nextClogged.id)
    }

    if (nextShifts >= NALA_MAX_SHIFTS) {
      finishBlitz(nextDrains, nextSpent, nextBonus)
    }
  }

  function handleReplay() {
    setDrains(createInitialDrains())
    setSelectedDrainId(NALA_BLITZ_DRAINS[0].id)
    setShiftsUsed(0)
    setSpentLakhs(0)
    setWaterBonus(0)
    setLastLog('')
    setPhase('playing')
  }

  return (
    <section className="rounded-3xl border border-saffron/40 bg-white/95 p-6 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-block rounded-full bg-sky-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-sky-800">
          Tactical Quest · Pre-Monsoon Nala Blitz
        </span>
        <div className="flex items-center gap-2 text-xs font-bold">
          {city.nalaBlitzCompleted && (
            <span className="rounded-full bg-emerald-india/10 px-2.5 py-1 text-emerald-india">
              Best: {city.nalaBlitzBestCleared}/{drains.length} clear
            </span>
          )}
          <span className="rounded-full bg-cream px-2.5 py-1 text-ink border border-cream-warm">
            Shifts Left: {shiftsLeft}/{NALA_MAX_SHIFTS}
          </span>
        </div>
      </div>

      <h3 className="mt-3 text-xl font-extrabold text-emerald-india">
        Storm Drain Preparedness — {city.name}
      </h3>
      <p className="mt-1 text-sm leading-relaxed text-ink/80">
        Monsoon clouds are approaching! Clear drains down to{' '}
        <strong>{NALA_CLEAR_THRESHOLD}% or lower</strong> across{' '}
        <strong>{NALA_MAX_SHIFTS} shifts</strong> to prevent waterlogging.
        Planned spend: <strong>₹{spentLakhs}L</strong> (Budget left:{' '}
        <strong className="text-emerald-india">₹{remainingBudget}L</strong>).
      </p>

      {/* Drain status grid */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {drains.map((drain) => {
          const risk = getRiskMeta(drain.blockage)
          const isSelected = phase === 'playing' && drain.id === selectedDrainId

          return (
            <button
              key={drain.id}
              type="button"
              disabled={phase !== 'playing'}
              onClick={() => setSelectedDrainId(drain.id)}
              className={`rounded-2xl border p-3.5 text-left transition-all ${
                phase === 'playing' ? 'cursor-pointer' : 'cursor-default'
              } ${
                isSelected
                  ? 'border-sky-600 bg-sky-50/70 ring-2 ring-sky-200'
                  : 'border-cream-warm bg-cream/65 hover:border-saffron'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-sm font-extrabold text-ink">
                  {drain.name}
                  {drain.hasMesh ? ' 🛡️' : ''}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${risk.badge}`}
                >
                  {risk.label}
                </span>
              </div>
              <p className="text-[11px] text-ink/60 mb-2">
                {drain.debris} · {drain.blockage}% blocked
              </p>
              <div className="h-2 w-full overflow-hidden rounded-full bg-cream-warm">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${risk.bar}`}
                  style={{ width: `${drain.blockage}%` }}
                />
              </div>
            </button>
          )
        })}
      </div>

      {/* Phase: Active crew dispatch */}
      {phase === 'playing' && (
        <div className="mt-5">
          <p className="mb-2 text-xs font-bold text-ink/70">
            Deploy a crew to{' '}
            <span className="text-sky-800">
              {drains.find((d) => d.id === selectedDrainId)?.name}
            </span>
            :
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {NALA_BLITZ_ACTIONS.map((action) => {
              const affordable = remainingBudget >= action.costLakhs
              return (
                <button
                  key={action.id}
                  type="button"
                  disabled={!affordable}
                  onClick={() => handleApplyAction(action)}
                  className={`rounded-2xl border p-3 text-left transition-all ${
                    affordable
                      ? 'cursor-pointer border-cream-warm bg-cream/70 hover:border-emerald-india hover:bg-emerald-india/5'
                      : 'cursor-not-allowed border-cream-warm bg-gray-50 opacity-55'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-xs font-extrabold text-ink">
                      {action.icon} {action.label}
                    </span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-emerald-india border border-cream-warm">
                      {action.costLakhs === 0 ? 'Free' : `₹${action.costLakhs}L`}
                    </span>
                  </div>
                  <p className="text-[11px] leading-snug text-ink/70">
                    {action.description}
                  </p>
                </button>
              )
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-ink/70">
              {lastLog ||
                'Tip: Use Suction Desilter on Critical drains and Free Manual Crew on Medium drains.'}
            </span>
            <button
              type="button"
              onClick={() => finishBlitz(drains, spentLakhs, waterBonus)}
              className="cursor-pointer rounded-full border border-sky-300 bg-sky-50 px-3 py-1.5 text-[11px] font-bold text-sky-800 hover:bg-sky-100"
            >
              Run Cloudburst Check ({clearedCount}/{drains.length} clear)
            </button>
          </div>
        </div>
      )}

      {/* Phase: Cloudburst summary */}
      {phase === 'done' && (
        <div className="mt-5 rounded-2xl border border-emerald-india/25 bg-cream/80 p-4">
          <h4 className="text-lg font-extrabold text-emerald-india">
            Cloudburst Result: {clearedCount}/{drains.length} Drains Clear!
          </h4>
          <p className="mt-1 text-sm leading-relaxed text-ink/80">
            {city.lastDecision?.type === 'nala-blitz'
              ? city.lastDecision.outcome
              : 'Your monsoon readiness stats have been applied to the city!'}
          </p>
          {lastLog && (
            <p className="mt-1.5 text-xs text-ink/60">Last action: {lastLog}</p>
          )}
          <button
            type="button"
            onClick={handleReplay}
            className="mt-4 cursor-pointer rounded-full bg-emerald-india px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-soft"
          >
            Replay Nala Blitz
          </button>
        </div>
      )}
    </section>
  )
}

export default NalaBlitzQuest
