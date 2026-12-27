import { useEffect, useRef, useState } from 'react'
import {
  playChallanStamp,
  playClick,
  playDholCelebration,
  playFail,
  playHorn,
  playSuccess,
} from '../services/soundEngine'

const ROUND_SECONDS = 30

// Playable Canvas Game: Traffic Rules & Red-Light Patrol!
// Stop before the zebra line on RED, go on GREEN, and zap litterers/wrong-side scooters!
function TrafficPatrolGame({ city, onComplete }) {
  const canvasRef = useRef(null)
  const stateRef = useRef({
    phase: 'intro',
    light: 'green', // 'green' | 'yellow' | 'red'
    lightTimer: 4.5,
    moving: false,
    progress: 0,
    timeLeft: ROUND_SECONDS,
    score: 0,
    violations: 0,
    challans: 0,
    combo: 1,
    violatedThisRed: false,
    targets: [], // flying litterers / wrong-side scooters to click & fine!
    toast: '',
    toastTimer: 0,
    spawnTimer: 1.5,
    pedX: -40,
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

  function startGame() {
    playClick()
    stateRef.current = {
      phase: 'playing',
      light: 'green',
      lightTimer: 4.0,
      moving: false,
      progress: 0,
      timeLeft: ROUND_SECONDS,
      score: 0,
      violations: 0,
      challans: 0,
      combo: 1,
      violatedThisRed: false,
      targets: [],
      toast: 'Hold DRIVE (or ↑) on GREEN! STOP on RED!',
      toastTimer: 2.2,
      spawnTimer: 1.4,
      pedX: -40,
      hudTick: 0,
    }
    setResult(null)
    setPhase('playing')
  }

  useEffect(() => {
    const cv = canvasRef.current
    if (!cv) return undefined
    const ctx = cv.getContext('2d')

    function onKeyDown(e) {
      if (stateRef.current.phase !== 'playing') return
      if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        e.preventDefault()
        stateRef.current.moving = true
      }
      if (e.key.toLowerCase() === 'h') {
        playHorn()
        stateRef.current.toast = 'HORN OK! Pedestrians crossing safely!'
        stateRef.current.toastTimer = 1.1
      }
    }
    function onKeyUp(e) {
      if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        stateRef.current.moving = false
      }
    }

    function handleCanvasClick(e) {
      const s = stateRef.current
      if (s.phase !== 'playing') return
      const rect = cv.getBoundingClientRect()
      const mx = ((e.clientX - rect.left) / rect.width) * cv.width
      const my = ((e.clientY - rect.top) / rect.height) * cv.height

      for (let i = s.targets.length - 1; i >= 0; i--) {
        const t = s.targets[i]
        if (Math.hypot(mx - t.x, my - t.y) < 34) {
          s.targets.splice(i, 1)
          s.challans += 1
          s.combo = Math.min(6, s.combo + 1)
          s.score += 50 * s.combo
          s.toast = `CHALLAN! ${t.label} (+${50 * s.combo})`
          s.toastTimer = 1.2
          playChallanStamp()
          playSuccess(s.combo)
          return
        }
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    cv.addEventListener('click', handleCanvasClick)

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
        if (s.toastTimer > 0) {
          s.toastTimer -= dt
          if (s.toastTimer <= 0) s.toast = ''
        }

        // Traffic signal cycle
        s.lightTimer -= dt
        if (s.lightTimer <= 0) {
          if (s.light === 'green') {
            s.light = 'yellow'
            s.lightTimer = 1.6
            s.toast = 'YELLOW! Slow down before Zebra Line!'
            s.toastTimer = 1.4
          } else if (s.light === 'yellow') {
            s.light = 'red'
            s.lightTimer = 3.2
            s.violatedThisRed = false
            s.pedX = 120
            s.toast = 'RED LIGHT! RELEASE DRIVE!'
            s.toastTimer = 2.0
          } else {
            s.light = 'green'
            s.lightTimer = 4.2
            if (!s.violatedThisRed) {
              s.score += 30
              s.toast = 'Rule Followed! +30 Civic Bonus!'
              s.toastTimer = 1.2
              playSuccess(s.combo)
            }
          }
        }

        // Movement & rule enforcement
        if (s.moving) {
          if (s.light === 'red') {
            if (!s.violatedThisRed) {
              s.violatedThisRed = true
              s.violations += 1
              s.combo = 1
              s.score = Math.max(0, s.score - 40)
              s.toast = 'VIOLATION! Jumped Red Light (-40)!'
              s.toastTimer = 1.8
              playFail()
            }
          } else {
            roadOffset = (roadOffset + dt * 240) % 64
            s.progress = Math.min(100, s.progress + dt * 7.5)
            s.score += dt * 12
          }
        }

        // Spawn window-litterers & wrong-side scooters to click/fine!
        s.spawnTimer -= dt
        if (s.spawnTimer <= 0) {
          s.spawnTimer = 1.7 + Math.random() * 1.1
          const kinds = [
            { icon: '🛵', label: 'Wrong-Side Scooter' },
            { icon: '🥤', label: 'Window Litterer' },
            { icon: '🚗', label: 'Spitting Driver' },
          ]
          const k = kinds[Math.floor(Math.random() * kinds.length)]
          s.targets.push({
            x: 110 + Math.random() * (W - 220),
            y: -25,
            speed: 72 + Math.random() * 48,
            ...k,
          })
        }

        for (let i = s.targets.length - 1; i >= 0; i--) {
          const t = s.targets[i]
          t.y += t.speed * dt
          if (t.y > H + 30) s.targets.splice(i, 1)
        }

        if (s.light === 'red') {
          s.pedX += dt * 130
        }

        // Finish round
        if (s.timeLeft <= 0 || s.progress >= 100) {
          s.phase = 'finished'
          const finalResult = {
            score: Math.round(s.score),
            challans: s.challans,
            violations: s.violations,
            reachedGoal: s.progress >= 100,
          }
          setResult(finalResult)
          setPhase('finished')
          if (finalResult.score > 0 || finalResult.challans > 0) {
            playDholCelebration()
          }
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

      // Sidewalk curbs & decorative trees
      ctx.fillStyle = '#15803d'
      for (const ty of [60, 160, 290, 360]) {
        ctx.beginPath()
        ctx.arc(45, ty, 20, 0, Math.PI * 2)
        ctx.arc(W - 45, ty + 20, 18, 0, Math.PI * 2)
        ctx.fill()
      }

      // Asphalt road with yellow curbs
      ctx.fillStyle = '#facc15'
      ctx.fillRect(84, 0, 6, H)
      ctx.fillRect(W - 90, 0, 6, H)
      ctx.fillStyle = '#1f2937'
      ctx.fillRect(90, 0, W - 180, H)

      // Subtle tire wear lanes
      ctx.fillStyle = 'rgba(255,255,255,0.03)'
      ctx.fillRect(150, 0, 90, H)
      ctx.fillRect(W - 240, 0, 90, H)

      // Lane dashes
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

      // Crossing Pedestrian / VIP Cow on RED!
      if (s.light === 'red') {
        ctx.font = '32px system-ui'
        ctx.textAlign = 'center'
        ctx.fillText('🐄', s.pedX % (W - 180) + 90, 232)
        ctx.fillText('🚶', ((s.pedX + 120) % (W - 180)) + 90, 232)
      }

      // Traffic Signal Box with glowing halo
      ctx.fillStyle = '#111827'
      ctx.fillRect(W - 76, 26, 56, 152)
      ctx.strokeStyle = '#facc15'
      ctx.lineWidth = 3
      ctx.strokeRect(W - 76, 26, 56, 152)
      ctx.fillStyle = '#334155'
      ctx.fillRect(W - 52, 178, 8, 52)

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

      // Player Patrol Van (sharper windshield, wheels & beacon)
      const vx = W / 2
      const vy = H - 102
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
      ctx.fillStyle = s.moving ? '#22c55e' : '#ef4444'
      ctx.fillRect(vx - 10, vy + 28, 20, 8)
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 3
      ctx.strokeRect(vx - 28, vy, 56, 80)
      ctx.font = 'bold 10px system-ui'
      ctx.fillStyle = '#ffffff'
      ctx.textAlign = 'center'
      ctx.fillText('SWACHH', vx, vy + 60)

      // Clickable Violator Targets!
      for (const t of s.targets) {
        ctx.fillStyle = 'rgba(220, 38, 38, 0.9)'
        ctx.beginPath()
        ctx.arc(t.x, t.y, 26, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#fef08a'
        ctx.lineWidth = 3
        ctx.stroke()
        ctx.font = '24px system-ui'
        ctx.fillText(t.icon, t.x, t.y + 8)
      }
    }

    rafId = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      cv.removeEventListener('click', handleCanvasClick)
    }
  }, [city.id])

  return (
    <div className="relative">
      <canvas
        ref={canvasRef}
        width={760}
        height={400}
        className="h-[340px] w-full cursor-crosshair bg-slate-900 sm:h-[400px]"
      />

      {/* Top HUD */}
      {phase === 'playing' && (
        <div className="pointer-events-none absolute top-3 left-3 right-3 flex flex-wrap justify-between gap-2 text-xs font-black">
          <div className="flex gap-2">
            <span className="rounded-lg border-2 border-ink bg-white px-2.5 py-1 text-ink">
              ⏱ {hud.timeLeft}s
            </span>
            <span className="rounded-lg border-2 border-ink bg-saffron px-2.5 py-1 text-ink">
              Route {hud.progress}%
            </span>
            <span className="rounded-lg border-2 border-ink bg-emerald-400 px-2.5 py-1 text-ink">
              {hud.score} pts (x{hud.combo})
            </span>
          </div>
          <div className="flex gap-2">
            <span className="rounded-lg border-2 border-ink bg-sky-300 px-2.5 py-1 text-ink">
              Challans: {hud.challans}
            </span>
            <span className="rounded-lg border-2 border-ink bg-red-600 px-2.5 py-1 text-white">
              Violations: {hud.violations}
            </span>
          </div>
        </div>
      )}

      {/* Toast */}
      {phase === 'playing' && hud.toast && (
        <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 rounded-full border-2 border-ink bg-white px-4 py-1 text-xs font-black text-ink shadow-[2px_2px_0_#111]">
          {hud.toast}
        </div>
      )}

      {/* Drive Control Bar — sits cleanly BELOW canvas so it never overlaps the patrol van */}
      {phase === 'playing' && (
        <div className="flex flex-wrap items-center justify-center gap-3 border-t-2 border-ink bg-slate-950 px-3 py-2.5">
          <button
            type="button"
            onPointerDown={() => setMoving(true)}
            onPointerUp={() => setMoving(false)}
            onPointerLeave={() => setMoving(false)}
            onPointerCancel={() => setMoving(false)}
            className={`cursor-pointer rounded-2xl border-[3px] border-ink px-7 py-2.5 text-sm font-black uppercase shadow-[4px_4px_0_#111] active:translate-y-0.5 ${
              hud.light === 'red' ? 'bg-red-600 text-white' : 'bg-emerald-400 text-ink'
            }`}
          >
            {hud.light === 'red' ? '🛑 STOP (RED!)' : 'HOLD TO DRIVE (W / ↑)'}
          </button>
          <span className="rounded-lg bg-white/10 px-2.5 py-1 text-[10px] font-bold text-cream">
            Tap red targets on the road to issue E-Challans!
          </span>
        </div>
      )}

      {/* Intro Overlay */}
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
            <strong>RED</strong> for cows &amp; pedestrians, and{' '}
            <strong>CLICK</strong> wrong-side scooters &amp; window-litterers to issue E-Challans!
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

      {/* Finish Overlay */}
      {phase === 'finished' && result && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 px-4 text-center backdrop-blur-sm">
          <span className="-skew-x-6 rounded-lg border-2 border-ink bg-saffron px-4 py-1 text-xs font-black uppercase text-ink">
            {result.score > 0 || result.challans > 0 ? 'Patrol Shift Complete!' : 'No Score — Try Again!'}
          </span>
          <h3 className="mt-2 text-3xl font-black text-white">
            Score: <span className="text-amber-300">{result.score}</span>
          </h3>
          <p className="mt-1 text-xs font-bold text-cream">
            Challans Issued: {result.challans} · Red-Light Violations: {result.violations}
            {result.score === 0 && result.challans === 0 ? ' · 0 XP earned' : ''}
          </p>
          <button
            type="button"
            onClick={startGame}
            className="mt-5 -skew-x-6 cursor-pointer rounded-xl border-[3px] border-ink bg-emerald-500 px-7 py-2.5 text-sm font-black uppercase text-white shadow-[4px_4px_0_#111]"
          >
            Play Again ↻
          </button>
        </div>
      )}
    </div>
  )
}

export default TrafficPatrolGame
