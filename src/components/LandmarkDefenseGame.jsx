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

// Aim-and-Shoot Arcade Defense: launch spinning chappal & water-cannon jets to protect your landmark!
function LandmarkDefenseGame({ city, onComplete }) {
  const canvasRef = useRef(null)
  const stateRef = useRef({
    phase: 'intro',
    timeLeft: ROUND_SECONDS,
    shields: 3,
    score: 0,
    blasted: 0,
    combo: 1,
    shake: 0,
    enemies: [],
    shots: [],
    splashes: [],
    sparks: [],
    popups: [],
    spawnTimer: 1.0,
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
      shake: 0,
      enemies: [],
      shots: [],
      splashes: [],
      sparks: [],
      popups: [],
      spawnTimer: 0.75,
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
      s.shots.push({
        sx: cv.width / 2,
        sy: cv.height - 96,
        tx: mx,
        ty: my,
        progress: 0,
      })
      s.splashes.push({ x: mx, y: my, r: 8, alpha: 1 })

      let hitAny = false
      for (let i = s.enemies.length - 1; i >= 0; i--) {
        const en = s.enemies[i]
        if (Math.hypot(mx - en.x, my - en.y) < en.radius + 20) {
          s.enemies.splice(i, 1)
          const pts = en.points * s.combo
          s.blasted += 1
          s.score += pts
          s.shake = 0.25
          s.popups.push({
            x: en.x,
            y: en.y - 10,
            text: `CHALLAN ₹500! +${pts}${s.combo > 1 ? ` (x${s.combo})` : ''}`,
            color: '#fde047',
            life: 0.85,
          })
          s.combo = Math.min(8, s.combo + 1)
          hitAny = true
          for (let k = 0; k < 10; k++) {
            const ang = (k / 10) * Math.PI * 2 + Math.random() * 0.4
            const spd = 80 + Math.random() * 105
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
        if (s.combo > 1) {
          s.combo = Math.max(1, s.combo - 2)
          s.popups.push({ x: mx, y: my - 12, text: 'MISS!', color: '#fca5a5', life: 0.55 })
        }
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
        if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 1.8)

        s.spawnTimer -= dt
        if (s.spawnTimer <= 0) {
          const pace = Math.max(0.55, 1.15 - (ROUND_SECONDS - s.timeLeft) * 0.022)
          s.spawnTimer = pace
          const types = [
            { icon: '🛍️', radius: 24, speed: 56, points: 25 },
            { icon: '🥤', radius: 22, speed: 68, points: 30 },
            { icon: '🚮', radius: 25, speed: 80, points: 45 },
          ]
          const pick = types[Math.floor(Math.random() * types.length)]
          s.enemies.push({
            x: 68 + Math.random() * (W - 136),
            y: -24,
            wobble: Math.random() * 6,
            ...pick,
          })
        }

        // Update enemies approaching the landmark!
        for (let i = s.enemies.length - 1; i >= 0; i--) {
          const en = s.enemies[i]
          en.y += en.speed * dt
          en.x += Math.sin(now * 0.004 + en.wobble) * 28 * dt
          if (en.y > H - 72) {
            s.enemies.splice(i, 1)
            s.shields = Math.max(0, s.shields - 1)
            s.combo = 1
            s.shake = 0.6
            s.popups.push({ x: en.x, y: H - 90, text: '🛡️ HIT!', color: '#ef4444', life: 0.9 })
            playFail()
          }
        }

        for (let i = s.shots.length - 1; i >= 0; i--) {
          s.shots[i].progress += dt * 7.5
          if (s.shots[i].progress >= 1.15) s.shots.splice(i, 1)
        }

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

        for (let i = s.popups.length - 1; i >= 0; i--) {
          const p = s.popups[i]
          p.y -= dt * 34
          p.life -= dt
          if (p.life <= 0) s.popups.splice(i, 1)
        }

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

      ctx.save()
      if (s.shake > 0) {
        ctx.translate((Math.random() - 0.5) * s.shake * 14, (Math.random() - 0.5) * s.shake * 10)
      }

      // Draw Sky + Twinkling Stars + Skyline
      const sky = ctx.createLinearGradient(0, 0, 0, H)
      sky.addColorStop(0, '#0b1120')
      sky.addColorStop(0.65, '#1e3a8a')
      sky.addColorStop(1, '#312e81')
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, W, H)

      ctx.fillStyle = 'rgba(255, 248, 220, 0.55)'
      for (let i = 0; i < 18; i++) {
        ctx.fillRect((i * 113 + 30) % W, (i * 47 + 18) % (H - 170), 2, 2)
      }
      ctx.fillStyle = '#fde68a'
      ctx.beginPath()
      ctx.arc(92, 62, 24, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)'
      for (let i = 0; i < 14; i++) {
        const bw = 42 + (i % 3) * 18
        const bh = 36 + ((i * 29) % 58)
        ctx.fillRect(i * 58 - 10, H - 72 - bh, bw, bh)
      }

      ctx.fillStyle = '#046a38'
      ctx.fillRect(0, H - 72, W, 72)
      ctx.fillStyle = '#065f46'
      ctx.fillRect(0, H - 72, W, 8)

      // City-distinct Heritage Monument silhouette!
      const mx = W / 2
      if (city.id === 'jaipur') {
        // Pink City Stepped Hawa Mahal Jharokha Palace!
        ctx.fillStyle = '#be185d'
        ctx.fillRect(mx - 120, H - 134, 240, 62)
        ctx.fillStyle = '#ec4899'
        ctx.fillRect(mx - 90, H - 164, 180, 32)
        ctx.fillStyle = '#f472b6'
        ctx.fillRect(mx - 54, H - 188, 108, 26)
        ctx.fillStyle = '#fef08a'
        for (let row = 0; row < 2; row++) {
          for (let col = -3; col <= 3; col++) {
            ctx.fillRect(mx + col * 28 - 6, H - 122 + row * 22, 12, 12)
          }
        }
      } else {
        ctx.fillStyle = '#c2410c'
        ctx.fillRect(mx - 125, H - 144, 24, 72)
        ctx.fillRect(mx + 101, H - 144, 24, 72)
        ctx.fillStyle = '#e07a16'
        ctx.fillRect(mx - 102, H - 126, 204, 58)
        ctx.fillStyle = '#f59e0b'
        ctx.beginPath()
        ctx.arc(mx, H - 126, 54, Math.PI, 0)
        ctx.fill()
        ctx.fillStyle = '#fde047'
        ctx.fillRect(mx - 2, H - 196, 4, 18)
        ctx.beginPath()
        ctx.arc(mx, H - 198, 5, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#7c2d12'
        for (const ox of [-58, 0, 58]) {
          ctx.beginPath()
          ctx.arc(mx + ox, H - 92, 16, Math.PI, 0)
          ctx.fillRect(mx + ox - 16, H - 92, 32, 24)
          ctx.fill()
        }
      }

      // Visual smudge marks when shields take hits
      const hitsTaken = Math.max(0, 3 - s.shields)
      if (hitsTaken > 0) {
        ctx.fillStyle = 'rgba(68, 64, 60, 0.72)'
        for (let k = 0; k < hitsTaken * 2; k++) {
          ctx.beginPath()
          ctx.arc(mx - 70 + k * 28, H - 84 - (k % 2) * 24, 12, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      ctx.fillStyle = '#fff8ec'
      ctx.font = 'bold 14px system-ui'
      ctx.textAlign = 'center'
      ctx.fillText(city.landmark?.name || `${city.name} Landmark`, mx, H - 36)

      // Flying spinning Chappal + Water-Jet Beam!
      for (const sh of s.shots) {
        const p = Math.min(1, sh.progress)
        const cx = sh.sx + (sh.tx - sh.sx) * p
        const cy = sh.sy + (sh.ty - sh.sy) * p - Math.sin(p * Math.PI) * 32

        ctx.strokeStyle = `rgba(56, 189, 248, ${Math.max(0, 0.85 - sh.progress * 0.65)})`
        ctx.lineWidth = 5
        ctx.beginPath()
        ctx.moveTo(sh.sx, sh.sy)
        ctx.lineTo(cx, cy)
        ctx.stroke()

        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate(sh.progress * 14)
        ctx.font = '24px system-ui'
        ctx.textAlign = 'center'
        ctx.fillText('🩴', 0, 8)
        ctx.restore()
      }

      // Bright high-contrast incoming litter-bugs
      for (const en of s.enemies) {
        ctx.fillStyle = 'rgba(220, 38, 38, 0.72)'
        ctx.beginPath()
        ctx.arc(en.x, en.y, en.radius + 5, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#fde047'
        ctx.lineWidth = 3
        ctx.stroke()
        ctx.font = '28px system-ui'
        ctx.textAlign = 'center'
        ctx.fillText(en.icon, en.x, en.y + 9)
      }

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
        ctx.arc(pk.x, pk.y, 4.5, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 1
      }

      for (const p of s.popups) {
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.4))
        ctx.font = '900 15px system-ui'
        ctx.textAlign = 'center'
        ctx.fillStyle = '#111827'
        ctx.fillText(p.text, p.x + 1.5, p.y + 1.5)
        ctx.fillStyle = p.color
        ctx.fillText(p.text, p.x, p.y)
        ctx.globalAlpha = 1
      }

      ctx.restore()
    }

    rafId = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(rafId)
      cv.removeEventListener('pointerdown', handleFire)
    }
  }, [city.id, city.name, city.landmark?.name])

  return (
    <div className="relative bg-slate-950">
      <canvas
        ref={canvasRef}
        width={760}
        height={400}
        className="aspect-[19/10] w-full cursor-crosshair bg-slate-900"
      />

      {phase === 'playing' && (
        <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 flex flex-wrap justify-between gap-1.5 text-[10px] font-black sm:text-xs">
          <div className="flex flex-wrap gap-1.5">
            <span className="rounded-lg border-2 border-ink bg-white px-2 py-0.5 text-ink sm:px-2.5 sm:py-1">
              ⏱ {hud.timeLeft}s
            </span>
            <span className="rounded-lg border-2 border-ink bg-emerald-400 px-2 py-0.5 text-ink sm:px-2.5 sm:py-1">
              {hud.score} pts (x{hud.combo})
            </span>
            <span className="rounded-lg border-2 border-ink bg-sky-300 px-2 py-0.5 text-ink sm:px-2.5 sm:py-1">
              Blasted: {hud.blasted}
            </span>
          </div>
          <span className="rounded-lg border-2 border-ink bg-saffron px-2 py-0.5 text-ink sm:px-2.5 sm:py-1">
            Shields: {'🛡️'.repeat(Math.max(0, hud.shields)) || '💔'}
          </span>
        </div>
      )}

      {phase === 'intro' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/65 px-4 text-center backdrop-blur-[2px]">
          <span className="mb-2 -skew-x-6 rounded-lg border-2 border-ink bg-sky-300 px-3 py-1 text-[11px] font-black uppercase text-ink">
            Heritage Zone · Chappal &amp; Challan
          </span>
          <h3 className="text-3xl font-black text-white drop-shadow-[3px_3px_0_#111] sm:text-4xl">
            Chappal &amp; Challan 🩴
          </h3>
          <p className="mt-2 max-w-md text-xs font-bold text-cream sm:text-sm">
            Tap falling plastic bags &amp; litter-bugs to launch your{' '}
            <strong>Flying Chappal &amp; Water Cannon</strong> before they trash{' '}
            <strong>{city.landmark?.name || city.name}</strong>!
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
