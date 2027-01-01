import { useEffect, useRef, useState } from 'react'
import {
  playChallanStamp,
  playClick,
  playCowMoo,
  playFail,
  playHorn,
  playSuccess,
  playUrgentTick,
} from '../services/soundEngine'

const ROUND_SECONDS = 30
const RED_GRACE_SECONDS = 0.25
const MAX_RED_VIOLATIONS = 3

// Playable Canvas Game: Traffic Rules & Red-Light Patrol!
// Stop before the zebra line on RED, honk crossing cows, and zap wrong-side scooters!
function TrafficPatrolGame({ city, onComplete, onReturnHub, lastRoundInfo }) {
  const canvasRef = useRef(null)
  const stateRef = useRef({
    phase: 'intro',
    light: 'green', // 'green' | 'yellow' | 'red'
    lightTimer: 4.0,
    lightMaxTime: 4.0,
    redElapsed: 0,
    moving: false,
    stallTimer: 0,
    redDrainCarry: 0,
    progress: 0,
    timeLeft: ROUND_SECONDS,
    lastUrgentSec: 0,
    score: 0,
    violations: 0,
    challans: 0,
    combo: 1,
    violatedThisRed: false,
    targets: [],
    popups: [],
    toast: '',
    toastTimer: 0,
    spawnTimer: 1.3,
    pedX: 98,
    pedActive: false,
    pedCleared: false,
    hudTick: 0,
  })
  const cbRef = useRef(onComplete)
  cbRef.current = onComplete

  const [phase, setPhase] = useState('intro')
  const [hud, setHud] = useState({
    light: 'green',
    timeLeft: ROUND_SECONDS,
    score: 0,
    challans: 0,
    violations: 0,
    progress: 0,
    combo: 1,
    toast: '',
  })
  const [result, setResult] = useState(null)

  function setMoving(active) {
    stateRef.current.moving = active
  }

  function triggerHorn() {
    const s = stateRef.current
    if (s.phase !== 'playing') return
    playHorn()
    if (s.light === 'red' && s.pedActive && !s.pedCleared) {
      s.pedCleared = true
      s.score += 20
      playCowMoo()
      s.popups.push({ x: 380, y: 270, text: 'MOO! +20 🐄', color: '#facc15', life: 0.95 })
      s.toast = 'VIP Cow honored & safely escorted! +20!'
    } else {
      s.popups.push({ x: 380, y: 270, text: 'HORN OK PLEASE! 📯', color: '#fde047', life: 0.85 })
      s.toast = 'HORN OK PLEASE! Pedestrians smiling!'
    }
    s.toastTimer = 1.2
  }

  function startGame() {
    playClick()
    stateRef.current = {
      phase: 'playing',
      light: 'green',
      lightTimer: 4.0,
      lightMaxTime: 4.0,
      redElapsed: 0,
      moving: false,
      stallTimer: 0,
      redDrainCarry: 0,
      progress: 0,
      timeLeft: ROUND_SECONDS,
      lastUrgentSec: 0,
      score: 0,
      violations: 0,
      challans: 0,
      combo: 1,
      violatedThisRed: false,
      targets: [],
      popups: [],
      toast: 'Hold DRIVE (or ↑) on GREEN! STOP on RED!',
      toastTimer: 2.2,
      spawnTimer: 1.2,
      pedX: 98,
      pedActive: false,
      pedCleared: false,
      hudTick: 0,
    }
    setHud({
      light: 'green',
      timeLeft: ROUND_SECONDS,
      score: 0,
      challans: 0,
      violations: 0,
      progress: 0,
      combo: 1,
      toast: 'Hold DRIVE (or ↑) on GREEN! STOP on RED!',
    })
    setResult(null)
    setPhase('playing')
  }

  function togglePause() {
    const s = stateRef.current
    if (s.phase === 'playing') {
      playClick()
      s.moving = false
      s.phase = 'paused'
      setPhase('paused')
    } else if (s.phase === 'paused') {
      playClick()
      s.phase = 'playing'
      setPhase('playing')
    }
  }

  useEffect(() => {
    const cv = canvasRef.current
    if (!cv) return undefined
    const ctx = cv.getContext('2d')

    function onKeyDown(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (
        document.querySelector('[role="dialog"]') ||
        e.target?.closest?.('input, textarea, select, [contenteditable="true"]')
      ) {
        return
      }
      const k = e.key.toLowerCase()
      if ((k === 'p' || e.key === 'Escape') && !e.repeat) {
        if (stateRef.current.phase === 'playing' || stateRef.current.phase === 'paused') {
          e.preventDefault()
          togglePause()
          return
        }
      }
      if (
        stateRef.current.phase === 'finished' &&
        !e.repeat &&
        (e.key === ' ' || e.key === 'Enter') &&
        !e.target?.closest?.('button, a, [role="tab"]')
      ) {
        e.preventDefault()
        startGame()
        return
      }
      if (stateRef.current.phase !== 'playing') return
      if (e.key === 'ArrowUp' || k === 'w') {
        e.preventDefault()
        stateRef.current.moving = true
      }
      if (k === 'h' && !e.repeat) {
        triggerHorn()
      }
    }
    function onKeyUp(e) {
      if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        stateRef.current.moving = false
      }
    }
    function onBlur() {
      stateRef.current.moving = false
    }

    function handleCanvasTap(e) {
      const s = stateRef.current
      if (s.phase !== 'playing') return
      const rect = cv.getBoundingClientRect()
      const mx = ((e.clientX - rect.left) / rect.width) * cv.width
      const my = ((e.clientY - rect.top) / rect.height) * cv.height

      for (let i = s.targets.length - 1; i >= 0; i--) {
        const t = s.targets[i]
        if (Math.hypot(mx - t.x, my - t.y) < 48) {
          s.targets.splice(i, 1)
          s.challans += 1
          const pts = 50 * s.combo
          s.score += pts
          s.combo = Math.min(6, s.combo + 1)
          s.popups.push({ x: t.x, y: t.y, text: `₹500 CHALLAN +${pts}`, color: '#fde047', life: 0.9 })
          s.toast = `CHALLAN! ${t.label} (+${pts})`
          s.toastTimer = 1.2
          playChallanStamp()
          playSuccess(s.combo)
          return
        }
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    cv.addEventListener('pointerdown', handleCanvasTap)

    let rafId = 0
    let prev = performance.now()
    let roadOffset = 0

    function frame(now) {
      rafId = requestAnimationFrame(frame)
      const dt = Math.min(0.05, (now - prev) / 1000)
      prev = now
      const s = stateRef.current
      const W = cv.width
      const H = cv.height

      if (s.phase === 'playing') {
        s.timeLeft = Math.max(0, s.timeLeft - dt)
        const ceilLeft = Math.ceil(s.timeLeft)
        if (ceilLeft <= 5 && ceilLeft > 0 && ceilLeft !== s.lastUrgentSec) {
          s.lastUrgentSec = ceilLeft
          playUrgentTick()
        }
        if (s.stallTimer > 0) s.stallTimer = Math.max(0, s.stallTimer - dt)
        if (s.toastTimer > 0) {
          s.toastTimer -= dt
          if (s.toastTimer <= 0) s.toast = ''
        }

        // Traffic signal cycle
        s.lightTimer -= dt
        if (s.light === 'red') s.redElapsed += dt
        if (s.lightTimer <= 0) {
          if (s.light === 'green') {
            s.light = 'yellow'
            s.lightTimer = 1.6
            s.lightMaxTime = 1.6
            s.toast = 'YELLOW! Slow down before Zebra Line!'
            s.toastTimer = 1.4
          } else if (s.light === 'yellow') {
            s.light = 'red'
            s.lightTimer = 3.2
            s.lightMaxTime = 3.2
            s.redElapsed = 0
            s.violatedThisRed = false
            s.pedActive = true
            s.pedCleared = false
            s.pedX = 98
            s.toast = 'RED LIGHT! STOP (Honk H for VIP Cow!)'
            s.toastTimer = 2.0
          } else {
            s.light = 'green'
            s.lightTimer = 4.2
            s.lightMaxTime = 4.2
            s.pedActive = false
            if (!s.violatedThisRed) {
              s.score += 30
              s.popups.push({ x: W / 2, y: H - 125, text: '+30 Clean Stop!', color: '#4ade80', life: 0.9 })
              s.toast = 'Rule Followed! +30 Civic Bonus!'
              s.toastTimer = 1.2
              playSuccess(s.combo)
            }
          }
        }

        // Movement & strict red-light enforcement (0.25s reaction grace + stall + 3-strike suspend!)
        if (s.moving) {
          if (s.light === 'red') {
            if (s.redElapsed > RED_GRACE_SECONDS) {
              if (!s.violatedThisRed) {
                s.violatedThisRed = true
                s.violations += 1
                s.combo = 1
                s.stallTimer = 1.15
                s.score = Math.max(0, s.score - 40)
                s.popups.push({ x: W / 2, y: H - 125, text: '-40 RED JUMP!', color: '#f87171', life: 1.0 })
                s.toast = `VIOLATION ${s.violations}/${MAX_RED_VIOLATIONS}! Stalled (-40)!`
                s.toastTimer = 1.8
                playFail()
              } else {
                s.redDrainCarry += 18 * dt
                if (s.redDrainCarry >= 5) {
                  const drain = Math.floor(s.redDrainCarry)
                  s.redDrainCarry -= drain
                  s.score = Math.max(0, s.score - drain)
                }
              }
            }
          } else if (s.stallTimer <= 0) {
            roadOffset = (roadOffset + dt * 240) % 64
            s.progress = Math.min(100, s.progress + dt * 7.8)
            s.score += dt * 12
          }
        }

        // Spawn window-litterers & wrong-side scooters to tap/fine!
        s.spawnTimer -= dt
        if (s.spawnTimer <= 0) {
          s.spawnTimer = 1.55 + Math.random() * 1.0
          const kinds = [
            { icon: '🛵', label: 'Wrong-Side Scooter' },
            { icon: '🥤', label: 'Window Litterer' },
            { icon: '🚗', label: 'Spitting Driver' },
          ]
          const k = kinds[Math.floor(Math.random() * kinds.length)]
          s.targets.push({
            x: 115 + Math.random() * (W - 230),
            y: -24,
            speed: 72 + Math.random() * 44,
            ...k,
          })
        }

        for (let i = s.targets.length - 1; i >= 0; i--) {
          const t = s.targets[i]
          t.y += t.speed * dt
          if (t.y > H + 30) s.targets.splice(i, 1)
        }

        for (let i = s.popups.length - 1; i >= 0; i--) {
          const p = s.popups[i]
          p.y -= dt * 36
          p.life -= dt
          if (p.life <= 0) s.popups.splice(i, 1)
        }

        if (s.light === 'red' && s.pedActive) {
          s.pedX += dt * (s.pedCleared ? 260 : 125)
          if (s.pedX >= W - 88) {
            s.pedActive = false
          }
        }

        // Finish round (or suspend on 3 red-light jumps)
        if (s.violations >= MAX_RED_VIOLATIONS || s.timeLeft <= 0 || s.progress >= 100) {
          const suspended = s.violations >= MAX_RED_VIOLATIONS
          s.phase = 'finished'
          s.moving = false
          const finalResult = suspended
            ? {
                score: 0,
                challans: 0,
                violations: s.violations,
                reachedGoal: false,
                suspended: true,
              }
            : {
                score: Math.round(s.score),
                challans: s.challans,
                violations: s.violations,
                reachedGoal: s.progress >= 100,
                suspended: false,
              }
          setResult(finalResult)
          setPhase('finished')
          if (suspended) playFail()
          cbRef.current?.(city.id, finalResult)
        }

        s.hudTick += dt
        if (s.hudTick > 0.08) {
          s.hudTick = 0
          setHud({
            light: s.light,
            timeLeft: Math.ceil(s.timeLeft),
            score: Math.round(s.score),
            challans: s.challans,
            violations: s.violations,
            progress: Math.round(s.progress),
            combo: s.combo,
            toast: s.toast,
          })
        }
      }

      // Draw lively Indian Junction scene
      ctx.fillStyle = '#065f46'
      ctx.fillRect(0, 0, W, H)

      ctx.fillStyle = '#15803d'
      for (const ty of [60, 160, 290, 360]) {
        ctx.beginPath()
        ctx.arc(45, ty, 20, 0, Math.PI * 2)
        ctx.arc(W - 45, ty + 20, 18, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.fillStyle = '#facc15'
      ctx.fillRect(84, 0, 6, H)
      ctx.fillRect(W - 90, 0, 6, H)
      ctx.fillStyle = '#1f2937'
      ctx.fillRect(90, 0, W - 180, H)

      ctx.fillStyle = 'rgba(255,255,255,0.03)'
      ctx.fillRect(150, 0, 90, H)
      ctx.fillRect(W - 240, 0, 90, H)

      ctx.strokeStyle = '#fef3c7'
      ctx.lineWidth = 4
      ctx.setLineDash([28, 36])
      ctx.lineDashOffset = -roadOffset
      ctx.beginPath()
      ctx.moveTo(W / 2, 0)
      ctx.lineTo(W / 2, H)
      ctx.stroke()
      ctx.setLineDash([])

      // Zebra Crossing
      for (let x = 104; x < W - 104; x += 44) {
        ctx.fillStyle = '#f8fafc'
        ctx.fillRect(x, 195, 26, 52)
      }
      ctx.fillStyle = s.light === 'red' ? '#ef4444' : '#f8fafc'
      ctx.fillRect(90, 250, W - 180, 7)

      if (s.light === 'red' && s.pedActive) {
        ctx.font = '32px system-ui'
        ctx.textAlign = 'center'
        ctx.fillText('🐄', s.pedX, 232)
        if (s.pedX + 74 < W - 88) {
          ctx.fillText('🚶', s.pedX + 74, 232)
        }
      }

      // Traffic Signal Box + phase progress bar
      ctx.fillStyle = '#111827'
      ctx.fillRect(W - 76, 26, 56, 152)
      ctx.strokeStyle = '#facc15'
      ctx.lineWidth = 3
      ctx.strokeRect(W - 76, 26, 56, 152)
      ctx.fillStyle = '#334155'
      ctx.fillRect(W - 52, 178, 8, 52)

      const signalPct = Math.max(0, Math.min(1, s.lightTimer / Math.max(0.5, s.lightMaxTime)))
      ctx.fillStyle = '#1e293b'
      ctx.fillRect(W - 74, 184, 52, 7)
      ctx.fillStyle = s.light === 'red' ? '#ef4444' : s.light === 'yellow' ? '#facc15' : '#22c55e'
      ctx.fillRect(W - 74, 184, 52 * signalPct, 7)

      const lights = [
        { key: 'red', y: 58, on: '#ef4444', off: '#450a0a', glow: 'rgba(239,68,68,0.45)' },
        { key: 'yellow', y: 102, on: '#facc15', off: '#422006', glow: 'rgba(250,204,21,0.45)' },
        { key: 'green', y: 146, on: '#22c55e', off: '#052e16', glow: 'rgba(34,197,94,0.45)' },
      ]
      for (const l of lights) {
        if (s.light === l.key) {
          ctx.fillStyle = l.glow
          ctx.beginPath()
          ctx.arc(W - 48, l.y, 24, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.fillStyle = s.light === l.key ? l.on : l.off
        ctx.beginPath()
        ctx.arc(W - 48, l.y, 15, 0, Math.PI * 2)
        ctx.fill()
      }

      // Player Patrol Van (animated engine bounce & brake lights!)
      const isCruising = s.moving && s.light !== 'red' && s.stallTimer <= 0
      const vanBob = isCruising ? Math.sin(now * 0.03) * 2.0 : 0
      const vx = W / 2
      const vy = H - 102 + vanBob
      ctx.fillStyle = '#111827'
      ctx.fillRect(vx - 33, vy + 12, 6, 18)
      ctx.fillRect(vx + 27, vy + 12, 6, 18)
      ctx.fillRect(vx - 33, vy + 52, 6, 18)
      ctx.fillRect(vx + 27, vy + 52, 6, 18)
      ctx.fillStyle = '#046a38'
      ctx.fillRect(vx - 28, vy, 56, 80)
      ctx.fillStyle = '#e0f2fe'
      ctx.fillRect(vx - 22, vy + 6, 44, 15)
      ctx.fillStyle = '#ff9933'
      ctx.fillRect(vx - 26, vy + 24, 52, 18)
      ctx.fillStyle = isCruising ? '#22c55e' : '#ef4444'
      ctx.fillRect(vx - 10, vy + 28, 20, 8)
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 3
      ctx.strokeRect(vx - 28, vy, 56, 80)
      ctx.font = 'bold 10px system-ui'
      ctx.fillStyle = '#ffffff'
      ctx.textAlign = 'center'
      ctx.fillText('SWACHH', vx, vy + 60)

      // Clickable Violator Targets (30px visual target, 48px touch hit radius)
      for (const t of s.targets) {
        ctx.fillStyle = 'rgba(220, 38, 38, 0.92)'
        ctx.beginPath()
        ctx.arc(t.x, t.y, 30, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#fef08a'
        ctx.lineWidth = 3.5
        ctx.stroke()
        ctx.font = '26px system-ui'
        ctx.fillText(t.icon, t.x, t.y + 9)
      }

      // Floating score/penalty popups
      for (const p of s.popups) {
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.4))
        ctx.font = '900 14px system-ui'
        ctx.fillStyle = '#111827'
        ctx.fillText(p.text, p.x + 1.5, p.y + 1.5)
        ctx.fillStyle = p.color
        ctx.fillText(p.text, p.x, p.y)
        ctx.globalAlpha = 1
      }
    }

    rafId = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      cv.removeEventListener('pointerdown', handleCanvasTap)
    }
  }, [city.id])

  return (
    <div className="relative bg-slate-950">
      {/* Proper 19:10 aspect ratio stops oval/van stretching on 390px phones */}
      <canvas
        ref={canvasRef}
        width={760}
        height={400}
        className="aspect-[19/10] w-full touch-none select-none cursor-crosshair bg-slate-900"
      />

      {phase === 'playing' && (
        <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 flex flex-wrap justify-between gap-1.5 text-[10px] font-black sm:text-xs">
          <div className="flex flex-wrap gap-1.5">
            <span className="rounded-lg border-2 border-ink bg-white px-2 py-0.5 text-ink sm:px-2.5 sm:py-1">
              ⏱ {hud.timeLeft}s
            </span>
            <span className="rounded-lg border-2 border-ink bg-saffron px-2 py-0.5 text-ink sm:px-2.5 sm:py-1">
              Route {hud.progress}%
            </span>
            <span className="rounded-lg border-2 border-ink bg-emerald-400 px-2 py-0.5 text-ink sm:px-2.5 sm:py-1">
              {hud.score} pts (x{hud.combo})
            </span>
          </div>
          <div className="pointer-events-auto flex items-center gap-1.5">
            <span className="rounded-lg border-2 border-ink bg-sky-300 px-2 py-0.5 text-ink sm:px-2.5 sm:py-1">
              Challans: {hud.challans}
            </span>
            <span className="rounded-lg border-2 border-ink bg-red-600 px-2 py-0.5 text-white sm:px-2.5 sm:py-1">
              Violations: {hud.violations}
            </span>
            <button
              type="button"
              onClick={togglePause}
              className="cursor-pointer rounded-lg border-2 border-ink bg-white px-2 py-0.5 text-ink hover:bg-cream sm:px-2.5 sm:py-1"
              aria-label="Pause patrol"
            >
              ⏸
            </button>
          </div>
        </div>
      )}

      {phase === 'playing' && hud.toast && (
        <div className="pointer-events-none absolute top-20 left-1/2 max-w-[92%] -translate-x-1/2 rounded-full border-2 border-ink bg-white px-3 py-0.5 text-center text-[11px] font-black text-ink shadow-[2px_2px_0_#111] sm:top-14 sm:px-4 sm:py-1 sm:text-xs">
          {hud.toast}
        </div>
      )}

      {phase === 'playing' && (
        <div className="flex flex-wrap items-center justify-center gap-2 border-t-2 border-ink bg-slate-950 px-3 py-2.5">
          <button
            type="button"
            onPointerDown={() => setMoving(true)}
            onPointerUp={() => setMoving(false)}
            onPointerLeave={() => setMoving(false)}
            onPointerCancel={() => setMoving(false)}
            className={`cursor-pointer rounded-2xl border-[3px] border-ink px-6 py-2 text-xs font-black uppercase shadow-[4px_4px_0_#111] active:translate-y-0.5 sm:px-7 sm:py-2.5 sm:text-sm ${
              hud.light === 'red' ? 'bg-red-600 text-white' : 'bg-emerald-400 text-ink'
            }`}
          >
            {hud.light === 'red' ? '🛑 STOP (RED!)' : 'HOLD TO DRIVE (W / ↑)'}
          </button>
          <button
            type="button"
            onClick={triggerHorn}
            className="cursor-pointer rounded-2xl border-[3px] border-ink bg-saffron px-4 py-2 text-xs font-black uppercase text-ink shadow-[3px_3px_0_#111] active:scale-95 sm:py-2.5"
          >
            📯 Horn (H)
          </button>
          <span className="rounded-lg bg-white/10 px-2.5 py-1 text-[10px] font-bold text-cream">
            Tap red icons to fine litterers!
          </span>
        </div>
      )}

      {phase === 'intro' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/65 px-4 text-center backdrop-blur-[2px]">
          <span className="mb-2 -skew-x-6 rounded-lg border-2 border-ink bg-amber-300 px-3 py-1 text-[11px] font-black uppercase text-ink">
            Traffic Zone · {city.name}
          </span>
          <h3 className="text-3xl font-black text-white drop-shadow-[3px_3px_0_#111] sm:text-4xl">
            Batti Tod Mat 🚦
          </h3>
          <p className="mt-2 max-w-md text-xs font-bold text-cream sm:text-sm">
            Hold <strong>DRIVE (W/↑)</strong> on <strong>GREEN</strong>, release on{' '}
            <strong>RED</strong>, press <strong>Horn (H)</strong> for crossing VIP cows,
            and <strong>TAP</strong> red violators to issue ₹500 E-Challans!
          </p>
          <button
            type="button"
            onClick={startGame}
            className="mt-5 -skew-x-6 cursor-pointer rounded-xl border-[3px] border-ink bg-emerald-500 px-8 py-3 text-base font-black uppercase text-white shadow-[5px_5px_0_#111] hover:scale-105"
          >
            Start Patrol →
          </button>
        </div>
      )}

      {phase === 'paused' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/75 px-4 text-center backdrop-blur-xs">
          <span className="-skew-x-6 rounded-lg border-2 border-ink bg-amber-300 px-4 py-1 text-xs font-black uppercase text-ink">
            Patrol Paused
          </span>
          <h3 className="mt-2 text-3xl font-black text-white">Batti Tod Mat ⏸</h3>
          <div className="mt-4 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={togglePause}
              className="cursor-pointer rounded-xl border-[3px] border-ink bg-emerald-500 px-6 py-2 text-sm font-black uppercase text-white shadow-[4px_4px_0_#111]"
            >
              Resume (P) ▶
            </button>
            <button
              type="button"
              onClick={startGame}
              className="cursor-pointer rounded-xl border-[3px] border-ink bg-saffron px-5 py-2 text-sm font-black uppercase text-ink shadow-[4px_4px_0_#111]"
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

      {phase === 'finished' && result && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 px-4 text-center backdrop-blur-sm">
          <span className="-skew-x-6 rounded-lg border-2 border-ink bg-saffron px-4 py-1 text-xs font-black uppercase text-ink">
            {result.suspended
              ? '🚔 Patrol Suspended — 3 Red-Light Jumps!'
              : result.score > 0 || result.challans > 0
                ? 'Patrol Shift Complete!'
                : 'No Score — Try Again!'}
          </span>
          <h3 className="mt-2 text-3xl font-black text-white">
            Score: <span className="text-amber-300">{result.score}</span>
          </h3>
          <p className="mt-1 text-xs font-bold text-cream">
            Challans Issued: {result.challans} · Red-Light Violations: {result.violations}
            {lastRoundInfo?.gameId === 'traffic'
              ? lastRoundInfo.xpEarned > 0
                ? ` · +${lastRoundInfo.xpEarned} XP${lastRoundInfo.streak >= 2 ? ` (🔥x${lastRoundInfo.streak})` : ''}`
                : ' · 0 XP earned'
              : result.suspended || (result.score === 0 && result.challans === 0)
                ? ' · 0 XP earned'
                : ''}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={startGame}
              className="-skew-x-6 cursor-pointer rounded-xl border-[3px] border-ink bg-emerald-500 px-7 py-2.5 text-sm font-black uppercase text-white shadow-[4px_4px_0_#111]"
            >
              Play Again (Space) ↻
            </button>
            {onReturnHub && (
              <button
                type="button"
                onClick={onReturnHub}
                className="-skew-x-6 cursor-pointer rounded-xl border-[3px] border-ink bg-white px-6 py-2.5 text-sm font-black uppercase text-ink shadow-[4px_4px_0_#111]"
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

export default TrafficPatrolGame
