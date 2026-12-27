import { useEffect, useRef, useState } from 'react'
import {
  playChallanStamp,
  playClick,
  playDholCelebration,
  playFail,
  playSplash,
  playSuccess,
} from '../services/soundEngine'

const ROUND_SECONDS = 25

// Aim-and-Shoot Arcade Defense: protect your city's Heritage Landmark from incoming litter-bugs!
function LandmarkDefenseGame({ city, onComplete }) {
  const canvasRef = useRef(null)
  const stateRef = useRef({
    phase: 'intro',
    timeLeft: ROUND_SECONDS,
    shields: 3,
    score: 0,
    blasted: 0,
    combo: 1,
    enemies: [],
    splashes: [],
    sparks: [],
    spawnTimer: 0.9,
    hudTick: 0,
  })
  const cbRef = useRef(onComplete)
  cbRef.current = onComplete

  const [phase, setPhase] = useState('intro')
  const [hud, setHud] = useState({
    timeLeft: ROUND_SECONDS,
    shields: 3,
    score: 0,
    blasted: 0,
    combo: 1,
  })
  const [result, setResult] = useState(null)

  function startGame() {
    playClick()
    stateRef.current = {
      phase: 'playing',
      timeLeft: ROUND_SECONDS,
      shields: 3,
      score: 0,
      blasted: 0,
      combo: 1,
      enemies: [],
      splashes: [],
      sparks: [],
      spawnTimer: 0.6,
      hudTick: 0,
    }
    setResult(null)
    setPhase('playing')
  }

  useEffect(() => {
    const cv = canvasRef.current
    if (!cv) return undefined
    const ctx = cv.getContext('2d')

    function handleFire(e) {
      const s = stateRef.current
      if (s.phase !== 'playing') return
      const rect = cv.getBoundingClientRect()
      const mx = ((e.clientX - rect.left) / rect.width) * cv.width
      const my = ((e.clientY - rect.top) / rect.height) * cv.height

      playSplash()
      s.splashes.push({ x: mx, y: my, r: 8, alpha: 1 })

      let hitAny = false
      for (let i = s.enemies.length - 1; i >= 0; i--) {
        const en = s.enemies[i]
        if (Math.hypot(mx - en.x, my - en.y) < en.radius + 18) {
          s.enemies.splice(i, 1)
          s.blasted += 1
          s.combo = Math.min(8, s.combo + 1)
          s.score += en.points * s.combo
          hitAny = true
          for (let k = 0; k < 8; k++) {
            const ang = (k / 8) * Math.PI * 2 + Math.random() * 0.4
            const spd = 70 + Math.random() * 90
            s.sparks.push({
              x: en.x,
              y: en.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              life: 0.45,
              color: k % 2 === 0 ? '#facc15' : '#38bdf8',
            })
          }
          playChallanStamp()
          playSuccess(s.combo)
        }
      }
      if (!hitAny) {
        s.combo = 1
      }
    }

    cv.addEventListener('pointerdown', handleFire)

    let rafId = 0
    let prev = performance.now()
    function frame(now) {
      rafId = requestAnimationFrame(frame)
      const dt = Math.min(0.05, (now - prev) / 1000)
      prev = now
      const s = stateRef.current
      const W = cv.width
      const H = cv.height

      if (s.phase === 'playing') {
        s.timeLeft = Math.max(0, s.timeLeft - dt)
        s.spawnTimer -= dt
        if (s.spawnTimer <= 0) {
          const pace = Math.max(0.42, 0.95 - (ROUND_SECONDS - s.timeLeft) * 0.02)
          s.spawnTimer = pace
          const types = [
            { icon: '🛍️', radius: 22, speed: 68, points: 25 },
            { icon: '🥤', radius: 20, speed: 82, points: 30 },
            { icon: '🚮', radius: 24, speed: 95, points: 45 },
          ]
          const pick = types[Math.floor(Math.random() * types.length)]
          s.enemies.push({
            x: 60 + Math.random() * (W - 120),
            y: -24,
            wobble: Math.random() * 6,
            ...pick,
          })
        }

        // Update enemies approaching the landmark!
        for (let i = s.enemies.length - 1; i >= 0; i--) {
          const en = s.enemies[i]
          en.y += en.speed * dt
          en.x += Math.sin(now * 0.004 + en.wobble) * 32 * dt
          if (en.y > H - 72) {
            s.enemies.splice(i, 1)
            s.shields -= 1
            s.combo = 1
            playFail()
          }
        }

        // Fade water splashes & hit-burst sparks
        for (let i = s.splashes.length - 1; i >= 0; i--) {
          const sp = s.splashes[i]
          sp.r += dt * 110
          sp.alpha -= dt * 2.8
          if (sp.alpha <= 0) s.splashes.splice(i, 1)
        }
        for (let i = s.sparks.length - 1; i >= 0; i--) {
          const pk = s.sparks[i]
          pk.x += pk.vx * dt
          pk.y += pk.vy * dt
          pk.life -= dt
          if (pk.life <= 0) s.sparks.splice(i, 1)
        }

        // End condition
        if (s.timeLeft <= 0 || s.shields <= 0) {
          s.phase = 'finished'
          const won = s.shields > 0
          const finalResult = {
            won,
            score: s.score,
            blasted: s.blasted,
            shieldsLeft: s.shields,
          }
          setResult(finalResult)
          setPhase('finished')
          if (won) playDholCelebration()
          cbRef.current?.(city.id, finalResult)
        }

        s.hudTick += dt
        if (s.hudTick > 0.08) {
          s.hudTick = 0
          setHud({
            timeLeft: Math.ceil(s.timeLeft),
            shields: s.shields,
            score: s.score,
            blasted: s.blasted,
            combo: s.combo,
          })
        }
      }

      // Draw Sky + Twinkling Stars + City Landmark Backdrop
      const sky = ctx.createLinearGradient(0, 0, 0, H)
      sky.addColorStop(0, '#0b1120')
      sky.addColorStop(0.65, '#1e3a8a')
      sky.addColorStop(1, '#312e81')
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, W, H)

      // Subtle starfield & glowing crescent moon
      ctx.fillStyle = 'rgba(255, 248, 220, 0.55)'
      for (let i = 0; i < 18; i++) {
        ctx.fillRect((i * 113 + 30) % W, (i * 47 + 18) % (H - 170), 2, 2)
      }
      ctx.fillStyle = '#fde68a'
      ctx.beginPath()
      ctx.arc(92, 62, 24, 0, Math.PI * 2)
      ctx.fill()

      // Distant city skyline silhouette
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)'
      for (let i = 0; i < 14; i++) {
        const bw = 42 + (i % 3) * 18
        const bh = 36 + ((i * 29) % 58)
        ctx.fillRect(i * 58 - 10, H - 72 - bh, bw, bh)
      }

      // Ground plaza
      ctx.fillStyle = '#046a38'
      ctx.fillRect(0, H - 72, W, 72)
      ctx.fillStyle = '#065f46'
      ctx.fillRect(0, H - 72, W, 8)

      // Central Heritage Monument to defend (side minarets, arches & dome!)
      const mx = W / 2
      ctx.fillStyle = '#c2410c'
      ctx.fillRect(mx - 125, H - 144, 24, 72)
      ctx.fillRect(mx + 101, H - 144, 24, 72)
      ctx.fillStyle = '#e07a16'
      ctx.fillRect(mx - 102, H - 126, 204, 58)
      ctx.fillStyle = '#f59e0b'
      ctx.beginPath()
      ctx.arc(mx, H - 126, 54, Math.PI, 0)
      ctx.fill()
      // Decorative dome finial
      ctx.fillStyle = '#fde047'
      ctx.fillRect(mx - 2, H - 196, 4, 18)
      ctx.beginPath()
      ctx.arc(mx, H - 198, 5, 0, Math.PI * 2)
      ctx.fill()
      // Arches
      ctx.fillStyle = '#7c2d12'
      for (const ox of [-58, 0, 58]) {
        ctx.beginPath()
        ctx.arc(mx + ox, H - 92, 16, Math.PI, 0)
        ctx.fillRect(mx + ox - 16, H - 92, 32, 24)
        ctx.fill()
      }
      ctx.fillStyle = '#fff8ec'
      ctx.font = 'bold 14px system-ui'
      ctx.textAlign = 'center'
      ctx.fillText(city.landmark?.name || `${city.name} Landmark`, mx, H - 40)

      // Incoming litter-bugs
      for (const en of s.enemies) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.25)'
        ctx.beginPath()
        ctx.arc(en.x, en.y, en.radius + 6, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#facc15'
        ctx.lineWidth = 2.5
        ctx.stroke()
        ctx.font = '28px system-ui'
        ctx.fillText(en.icon, en.x, en.y + 9)
      }

      // Water cannon splash rings & hit sparks
      for (const sp of s.splashes) {
        ctx.strokeStyle = `rgba(56, 189, 248, ${Math.max(0, sp.alpha)})`
        ctx.lineWidth = 5
        ctx.beginPath()
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2)
        ctx.stroke()
      }
      for (const pk of s.sparks) {
        ctx.globalAlpha = Math.max(0, pk.life * 2)
        ctx.fillStyle = pk.color
        ctx.beginPath()
        ctx.arc(pk.x, pk.y, 4, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 1
      }
    }

    rafId = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(rafId)
      cv.removeEventListener('pointerdown', handleFire)
    }
  }, [city.id, city.name, city.landmark?.name])

  return (
    <div className="relative">
      <canvas
        ref={canvasRef}
        width={760}
        height={400}
        className="h-[340px] w-full cursor-crosshair bg-slate-900 sm:h-[400px]"
      />

      {phase === 'playing' && (
        <div className="pointer-events-none absolute top-3 left-3 right-3 flex flex-wrap justify-between gap-2 text-xs font-black">
          <div className="flex gap-2">
            <span className="rounded-lg border-2 border-ink bg-white px-2.5 py-1 text-ink">
              ⏱ {hud.timeLeft}s
            </span>
            <span className="rounded-lg border-2 border-ink bg-emerald-400 px-2.5 py-1 text-ink">
              {hud.score} pts (x{hud.combo})
            </span>
            <span className="rounded-lg border-2 border-ink bg-sky-300 px-2.5 py-1 text-ink">
              Blasted: {hud.blasted}
            </span>
          </div>
          <span className="rounded-lg border-2 border-ink bg-saffron px-2.5 py-1 text-ink">
            Shields: {'🛡️'.repeat(Math.max(0, hud.shields)) || '💔'}
          </span>
        </div>
      )}

      {phase === 'intro' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/65 px-4 text-center backdrop-blur-[2px]">
          <span className="mb-2 -skew-x-6 rounded-lg border-2 border-ink bg-sky-300 px-3 py-1 text-[11px] font-black uppercase text-ink">
            Landmark Defense · Aim &amp; Shoot
          </span>
          <h3 className="text-3xl font-black text-white drop-shadow-[3px_3px_0_#111] sm:text-4xl">
            Chappal &amp; Challan 🩴
          </h3>
          <p className="mt-2 max-w-md text-xs font-bold text-cream sm:text-sm">
            Click/tap incoming plastic bags &amp; litter-bugs to blast them with
            your <strong>Water Cannon &amp; E-Challan Stamp</strong> before they
            trash <strong>{city.landmark?.name || city.name}</strong>!
          </p>
          <button
            type="button"
            onClick={startGame}
            className="mt-5 -skew-x-6 cursor-pointer rounded-xl border-[3px] border-ink bg-sky-400 px-8 py-3 text-base font-black uppercase text-ink shadow-[5px_5px_0_#111] hover:scale-105"
          >
            Defend Landmark →
          </button>
        </div>
      )}

      {phase === 'finished' && result && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 px-4 text-center backdrop-blur-sm">
          <span className="-skew-x-6 rounded-lg border-2 border-ink bg-saffron px-4 py-1 text-xs font-black uppercase text-ink">
            {result.won
              ? '🏆 Landmark Protected!'
              : result.blasted === 0
                ? '❌ Zero Blasted — Try Again!'
                : '⚠️ Landmark Trashed!'}
          </span>
          <h3 className="mt-2 text-3xl font-black text-white">
            Score: <span className="text-amber-300">{result.score}</span>
          </h3>
          <p className="mt-1 text-xs font-bold text-cream">
            Litter-bugs Blasted: {result.blasted} · Shields Left: {result.shieldsLeft}/3
            {result.blasted === 0 && !result.won ? ' · 0 XP earned' : ''}
          </p>
          <button
            type="button"
            onClick={startGame}
            className="mt-5 -skew-x-6 cursor-pointer rounded-xl border-[3px] border-ink bg-sky-400 px-7 py-2.5 text-sm font-black uppercase text-ink shadow-[4px_4px_0_#111]"
          >
            Play Again ↻
          </button>
        </div>
      )}
    </div>
  )
}

export default LandmarkDefenseGame
