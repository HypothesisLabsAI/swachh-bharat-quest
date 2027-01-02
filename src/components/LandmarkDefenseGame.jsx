import { useEffect, useRef, useState } from 'react'
import {
  playChallanStamp,
  playClick,
  playFail,
  playSplash,
  playSuccess,
} from '../services/soundEngine'

const ROUND_SECONDS = 25

function drawCityMonument(ctx, cityId, mx, H, now) {
  if (cityId === 'jaipur') {
    // Stepped Pink City Hawa Mahal Jharokha Palace
    ctx.fillStyle = '#be185d'
    ctx.fillRect(mx - 122, H - 136, 244, 64)
    ctx.fillStyle = '#ec4899'
    ctx.fillRect(mx - 92, H - 166, 184, 32)
    ctx.fillStyle = '#f472b6'
    ctx.fillRect(mx - 54, H - 190, 108, 26)
    ctx.fillStyle = '#fef08a'
    for (let row = 0; row < 2; row++) {
      for (let col = -3; col <= 3; col++) {
        ctx.fillRect(mx + col * 28 - 6, H - 124 + row * 22, 12, 12)
      }
    }
    return
  }

  if (cityId === 'indore') {
    // Royal Golden Rajwada Palace Arch & Maratha Balconies
    ctx.fillStyle = '#b45309'
    ctx.fillRect(mx - 118, H - 144, 236, 72)
    ctx.fillStyle = '#d97706'
    ctx.fillRect(mx - 88, H - 172, 176, 30)
    ctx.fillStyle = '#fbbf24'
    ctx.fillRect(mx - 42, H - 196, 84, 26)
    ctx.fillStyle = '#78350f'
    ctx.beginPath()
    ctx.arc(mx, H - 102, 28, Math.PI, 0)
    ctx.fillRect(mx - 28, H - 102, 56, 30)
    ctx.fill()
    ctx.fillStyle = '#fef3c7'
    for (const bx of [-78, -50, 50, 78]) {
      ctx.fillRect(mx + bx - 8, H - 156, 16, 18)
    }
    return
  }

  if (cityId === 'varanasi') {
    // Tiered Ganga Ghats Steps + Temple Shikhara + Flickering Diyas
    ctx.fillStyle = '#9a3412'
    ctx.fillRect(mx - 135, H - 94, 270, 22)
    ctx.fillStyle = '#c2410c'
    ctx.fillRect(mx - 110, H - 116, 220, 22)
    ctx.fillStyle = '#ea580c'
    ctx.beginPath()
    ctx.moveTo(mx - 48, H - 116)
    ctx.lineTo(mx, H - 204)
    ctx.lineTo(mx + 48, H - 116)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#fde047'
    ctx.fillRect(mx - 2, H - 216, 4, 14)
    for (let i = -4; i <= 4; i++) {
      const glow = 0.65 + Math.sin(now * 0.008 + i) * 0.35
      ctx.fillStyle = `rgba(253, 224, 71, ${glow})`
      ctx.beginPath()
      ctx.arc(mx + i * 26, H - 78, 3.5, 0, Math.PI * 2)
      ctx.fill()
    }
    return
  }

  if (cityId === 'kolkata') {
    // Iconic Twin-Tower Howrah Cantilever Span
    ctx.fillStyle = '#334155'
    ctx.fillRect(mx - 88, H - 182, 20, 110)
    ctx.fillRect(mx + 68, H - 182, 20, 110)
    ctx.strokeStyle = '#fbbf24'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(mx - 138, H - 118)
    ctx.lineTo(mx - 78, H - 178)
    ctx.lineTo(mx, H - 146)
    ctx.lineTo(mx + 78, H - 178)
    ctx.lineTo(mx + 138, H - 118)
    ctx.stroke()
    ctx.fillStyle = '#475569'
    ctx.fillRect(mx - 144, H - 118, 288, 12)
    ctx.fillStyle = '#0284c7'
    ctx.fillRect(mx - 148, H - 82, 296, 10)
    return
  }

  if (cityId === 'kochi') {
    // Kerala Chinese Fishing Nets & Backwater Pavilion
    ctx.fillStyle = '#0f766e'
    ctx.fillRect(mx - 76, H - 116, 152, 44)
    ctx.fillStyle = '#f59e0b'
    ctx.beginPath()
    ctx.moveTo(mx - 92, H - 116)
    ctx.lineTo(mx, H - 156)
    ctx.lineTo(mx + 92, H - 116)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#fde68a'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(mx - 136, H - 72)
    ctx.lineTo(mx - 96, H - 166)
    ctx.lineTo(mx - 148, H - 136)
    ctx.moveTo(mx + 136, H - 72)
    ctx.lineTo(mx + 96, H - 166)
    ctx.lineTo(mx + 148, H - 136)
    ctx.stroke()
    ctx.fillStyle = '#15803d'
    ctx.beginPath()
    ctx.arc(mx - 118, H - 168, 16, 0, Math.PI * 2)
    ctx.arc(mx + 118, H - 168, 16, 0, Math.PI * 2)
    ctx.fill()
    return
  }

  if (cityId === 'bengaluru') {
    // Vidhana Soudha Granite Columns & Central Dome + Pink Blossoms
    ctx.fillStyle = '#cbd5e1'
    ctx.fillRect(mx - 124, H - 142, 248, 70)
    ctx.fillStyle = '#e2e8f0'
    ctx.beginPath()
    ctx.arc(mx, H - 142, 40, Math.PI, 0)
    ctx.fill()
    ctx.fillStyle = '#64748b'
    for (let col = -5; col <= 5; col++) {
      ctx.fillRect(mx + col * 20 - 3, H - 134, 6, 56)
    }
    ctx.fillStyle = '#f472b6'
    ctx.beginPath()
    ctx.arc(mx - 146, H - 102, 18, 0, Math.PI * 2)
    ctx.arc(mx + 146, H - 102, 18, 0, Math.PI * 2)
    ctx.fill()
    return
  }

  if (cityId === 'pune') {
    // Shaniwar Wada Bastion Gate & Saffron Pennant
    ctx.fillStyle = '#44403c'
    ctx.fillRect(mx - 114, H - 154, 42, 82)
    ctx.fillRect(mx + 72, H - 154, 42, 82)
    ctx.fillStyle = '#57534e'
    ctx.fillRect(mx - 74, H - 140, 148, 68)
    ctx.fillStyle = '#78350f'
    ctx.beginPath()
    ctx.arc(mx, H - 102, 28, Math.PI, 0)
    ctx.fillRect(mx - 28, H - 102, 56, 30)
    ctx.fill()
    ctx.fillStyle = '#ff9933'
    ctx.fillRect(mx - 2, H - 186, 3, 46)
    ctx.beginPath()
    ctx.moveTo(mx + 1, H - 186)
    ctx.lineTo(mx + 30, H - 176)
    ctx.lineTo(mx + 1, H - 166)
    ctx.closePath()
    ctx.fill()
    return
  }

  if (cityId === 'chennai') {
    // Striped Red & White Marina Lighthouse + Rotating Light Beam
    ctx.fillStyle = '#0284c7'
    ctx.fillRect(mx - 148, H - 84, 296, 12)
    const stripes = ['#dc2626', '#f8fafc', '#dc2626', '#f8fafc', '#dc2626']
    stripes.forEach((col, i) => {
      ctx.fillStyle = col
      ctx.fillRect(mx - 24 + i * 1.2, H - 96 - i * 20, 48 - i * 2.4, 20)
    })
    ctx.fillStyle = '#fef08a'
    ctx.beginPath()
    ctx.arc(mx, H - 200, 12, 0, Math.PI * 2)
    ctx.fill()
    const beamAngle = Math.sin(now * 0.002) * 0.4
    ctx.fillStyle = 'rgba(254, 240, 138, 0.22)'
    ctx.beginPath()
    ctx.moveTo(mx, H - 200)
    ctx.lineTo(mx - 130 + beamAngle * 90, H - 260)
    ctx.lineTo(mx + 130 + beamAngle * 90, H - 260)
    ctx.closePath()
    ctx.fill()
    return
  }

  // Default Heritage Arch Monument (custom & other Indian cities)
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

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1
  const dy = y2 - y1
  const lenSq = dx * dx + dy * dy
  if (lenSq === 0) return Math.hypot(px - x1, py - y1)
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq))
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy))
}

function drawLitterBugSprite(ctx, en, now) {
  const pulse = Math.sin(now * 0.015 + en.wobble)
  const flap = Math.sin(now * 0.02 + en.wobble) * 6

  ctx.save()
  ctx.translate(en.x, en.y)

  if (en.kind === 'triple-orb') {
    ctx.fillStyle = 'rgba(250, 204, 21, 0.35)'
    ctx.beginPath()
    ctx.arc(0, 0, en.radius + 7 + pulse * 3, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#facc15'
    ctx.strokeStyle = '#111827'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(0, 0, en.radius - 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = '#111827'
    ctx.font = '900 18px system-ui'
    ctx.textAlign = 'center'
    ctx.fillText('⚡', 0, 5)
    ctx.font = '900 9px system-ui'
    ctx.fillStyle = '#fef08a'
    ctx.fillText('TRIPLE', 0, -en.radius - 6)
    ctx.restore()
    return
  }

  if (en.kind === 'plastic-boss') {
    // Glowing Polythene King Boss with Crown & 3-HP Bar!
    ctx.fillStyle = 'rgba(147, 51, 234, 0.35)'
    ctx.beginPath()
    ctx.arc(0, 0, en.radius + 9 + pulse * 3, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#7e22ce'
    ctx.strokeStyle = '#fde047'
    ctx.lineWidth = 3.5
    ctx.beginPath()
    ctx.moveTo(-26, -10)
    ctx.lineTo(-34, -32 - flap * 0.5)
    ctx.lineTo(-14, -22)
    ctx.lineTo(0, -34)
    ctx.lineTo(14, -22)
    ctx.lineTo(34, -32 + flap * 0.5)
    ctx.lineTo(26, -10)
    ctx.quadraticCurveTo(32, 26, 0, 28)
    ctx.quadraticCurveTo(-32, 26, -26, -10)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Golden Crown
    ctx.fillStyle = '#facc15'
    ctx.beginPath()
    ctx.moveTo(-16, -26)
    ctx.lineTo(-18, -42)
    ctx.lineTo(-6, -34)
    ctx.lineTo(0, -45)
    ctx.lineTo(6, -34)
    ctx.lineTo(18, -42)
    ctx.lineTo(16, -26)
    ctx.closePath()
    ctx.fill()

    // Menacing eyes & jagged grin
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.arc(-10, -2, 6, 0, Math.PI * 2)
    ctx.arc(10, -2, 6, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#dc2626'
    ctx.beginPath()
    ctx.arc(-9, -2, 3, 0, Math.PI * 2)
    ctx.arc(9, -2, 3, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#fde047'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(-13, 12)
    ctx.lineTo(-5, 8)
    ctx.lineTo(0, 14)
    ctx.lineTo(5, 8)
    ctx.lineTo(13, 12)
    ctx.stroke()

    // 3-Segment Boss HP Bar
    const barW = 54
    ctx.fillStyle = '#111827'
    ctx.fillRect(-barW / 2 - 2, -56, barW + 4, 8)
    for (let h = 0; h < en.maxHp; h++) {
      ctx.fillStyle = h < en.hp ? '#ef4444' : '#334155'
      ctx.fillRect(-barW / 2 + h * 18, -54, 16, 4)
    }
    ctx.restore()
    return
  }

  // Danger halo behind standard litter-bugs
  ctx.fillStyle = 'rgba(220, 38, 38, 0.55)'
  ctx.beginPath()
  ctx.arc(0, 0, en.radius + 3, 0, Math.PI * 2)
  ctx.fill()

  if (en.kind === 'polythene') {
    // Flapping evil polythene bag monster
    ctx.fillStyle = '#f8fafc'
    ctx.strokeStyle = '#1f2937'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(-16, -6)
    ctx.lineTo(-22, -22 - flap * 0.6)
    ctx.lineTo(-8, -12)
    ctx.lineTo(8, -12)
    ctx.lineTo(22, -22 + flap * 0.6)
    ctx.lineTo(16, -6)
    ctx.quadraticCurveTo(20, 18, 0, 20)
    ctx.quadraticCurveTo(-20, 18, -16, -6)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = '#ef4444'
    ctx.beginPath()
    ctx.arc(-6, 1, 3.2, 0, Math.PI * 2)
    ctx.arc(6, 1, 3.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#1f2937'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(-7, 9)
    ctx.lineTo(0, 12)
    ctx.lineTo(7, 9)
    ctx.stroke()
  } else if (en.kind === 'cup-bot') {
    // Bouncing crushed soda cup villain with tilting straw
    ctx.rotate(pulse * 0.16)
    ctx.strokeStyle = '#fde047'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(4, -14)
    ctx.lineTo(12, -27)
    ctx.stroke()

    ctx.fillStyle = '#38bdf8'
    ctx.strokeStyle = '#111827'
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.moveTo(-14, -12)
    ctx.lineTo(14, -12)
    ctx.lineTo(10, 16)
    ctx.lineTo(-10, 16)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = '#fef08a'
    ctx.fillRect(-16, -15, 32, 5)
    ctx.fillStyle = '#111827'
    ctx.fillRect(-7, -3, 4, 4)
    ctx.fillRect(3, -3, 4, 4)
    ctx.fillRect(-5, 6, 10, 3)
  } else {
    // Waddling garbage imp with kicking boots
    const kick = Math.sin(now * 0.022 + en.wobble) * 5
    ctx.fillStyle = '#111827'
    ctx.fillRect(-12, 13 + kick * 0.4, 8, 7)
    ctx.fillRect(4, 13 - kick * 0.4, 8, 7)

    ctx.fillStyle = '#f97316'
    ctx.strokeStyle = '#fef08a'
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.arc(0, 0, 17, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.arc(-6, -3, 4.2, 0, Math.PI * 2)
    ctx.arc(6, -3, 4.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#111827'
    ctx.beginPath()
    ctx.arc(-5, -3, 2, 0, Math.PI * 2)
    ctx.arc(5, -3, 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#7c2d12'
    ctx.fillRect(-7, 6, 14, 4)
  }

  ctx.restore()
}

// Aim-and-Shoot Arcade Defense: launch spinning chappal & water-cannon jets to protect your landmark!
function LandmarkDefenseGame({ city, onComplete, onReturnHub, lastRoundInfo }) {
  const canvasRef = useRef(null)
  const stateRef = useRef({
    phase: 'intro',
    timeLeft: ROUND_SECONDS,
    shields: 3,
    score: 0,
    blasted: 0,
    combo: 1,
    shake: 0,
    hitstop: 0,
    tripleTime: 0,
    tripleOrbTimer: 6.5,
    aimAngle: -Math.PI / 2,
    turretRecoil: 0,
    bossSpawned: false,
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
    tripleTime: 0,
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
      hitstop: 0,
      tripleTime: 0,
      tripleComboGranted: false,
      tripleOrbTimer: 6.5,
      aimAngle: -Math.PI / 2,
      turretRecoil: 0,
      bossSpawned: false,
      enemies: [],
      shots: [],
      splashes: [],
      sparks: [],
      popups: [],
      spawnTimer: 0.75,
      hudTick: 0,
    }
    setHud({
      timeLeft: ROUND_SECONDS,
      shields: 3,
      score: 0,
      blasted: 0,
      combo: 1,
      tripleTime: 0,
    })
    setResult(null)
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

  useEffect(() => {
    const cv = canvasRef.current
    if (!cv) return undefined
    const ctx = cv.getContext('2d')

    // Cache gradient once outside animation loop (zero per-frame gradient allocations!)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, cv.height)
    skyGrad.addColorStop(0, '#0b1120')
    skyGrad.addColorStop(0.65, '#1e3a8a')
    skyGrad.addColorStop(1, '#312e81')

    function onKeyDown(e) {
      if (
        document.querySelector('[role="dialog"]') ||
        e.target?.closest?.('input, textarea, select, [contenteditable="true"]')
      ) {
        return
      }
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      const k = e.key.toLowerCase()
      if (k === 'p' || e.key === 'Escape') {
        if (stateRef.current.phase === 'playing' || stateRef.current.phase === 'paused') {
          e.preventDefault()
          togglePause()
        }
        return
      }
      if (
        stateRef.current.phase === 'finished' &&
        (e.key === ' ' || e.key === 'Enter') &&
        !e.target?.closest?.('button, a, [role="tab"]')
      ) {
        e.preventDefault()
        startGame()
      }
    }
    window.addEventListener('keydown', onKeyDown)

    function handleFire(e) {
      const s = stateRef.current
      if (s.phase !== 'playing') return
      const rect = cv.getBoundingClientRect()
      const mx = ((e.clientX - rect.left) / rect.width) * cv.width
      const my = ((e.clientY - rect.top) / rect.height) * cv.height

      const sx = cv.width / 2
      const sy = cv.height - 96
      const baseAngle = Math.atan2(my - sy, mx - sx)
      s.aimAngle = baseAngle
      s.turretRecoil = 1.0

      const pushCapped = (arr, item, max) => {
        if (arr.length >= max) arr.shift()
        arr.push(item)
      }

      playSplash()
      const isTriple = s.tripleTime > 0
      const fanAngles = isTriple ? [baseAngle, baseAngle - 0.24, baseAngle + 0.24] : [baseAngle]
      const rayLen = Math.max(220, Math.hypot(mx - sx, my - sy))
      const hitThisTap = new Set()

      let hitAny = false
      for (const ang of fanAngles) {
        const isCenter = ang === baseAngle
        const tx = isCenter ? mx : sx + Math.cos(ang) * rayLen
        const ty = isCenter ? my : sy + Math.sin(ang) * rayLen
        pushCapped(s.shots, { sx, sy, tx, ty, progress: 0 }, 24)
        pushCapped(s.splashes, { x: tx, y: ty, r: 8, alpha: 1 }, 24)

        for (let i = s.enemies.length - 1; i >= 0; i--) {
          const en = s.enemies[i]
          if (hitThisTap.has(en)) continue
          const directHit = Math.hypot(tx - en.x, ty - en.y) < en.radius + 22
          const fanBeamHit = !isCenter && distToSegment(en.x, en.y, sx, sy, tx, ty) < en.radius + 20
          if (directHit || fanBeamHit) {
            hitAny = true
            hitThisTap.add(en)
            if (en.kind === 'triple-orb') {
              s.enemies.splice(i, 1)
              s.tripleTime = 5.0
              s.score += 40
              s.shake = Math.max(s.shake, 0.25)
              pushCapped(s.popups, {
                x: en.x,
                y: en.y - 12,
                text: '⚡ TRIPLE CHAPPAL 5s!',
                color: '#facc15',
                life: 1.0,
                maxLife: 1.0,
              }, 24)
              for (let k = 0; k < 12; k++) {
                const pa = (k / 12) * Math.PI * 2
                pushCapped(s.sparks, {
                  x: en.x,
                  y: en.y,
                  vx: Math.cos(pa) * 115,
                  vy: Math.sin(pa) * 115,
                  life: 0.45,
                  color: '#facc15',
                }, 120)
              }
              playSuccess(6)
              break
            }

            if (en.hp > 1) {
              en.hp -= 1
              en.y = Math.max(-36, en.y - 22)
              s.shake = 0.25
              pushCapped(s.popups, {
                x: en.x,
                y: en.y - 18,
                text: `ARMOR HIT! (${en.hp}/${en.maxHp})`,
                color: '#c084fc',
                life: 0.7,
                maxLife: 0.7,
              }, 24)
              playChallanStamp()
            } else {
              s.enemies.splice(i, 1)
              const pts = en.points * s.combo
              s.blasted += 1
              s.score += pts
              if (en.kind === 'plastic-boss') {
                s.hitstop = 0.045
                s.shake = 0.55
              } else {
                s.shake = Math.max(s.shake, 0.25)
              }
              pushCapped(s.popups, {
                x: en.x,
                y: en.y - 10,
                text:
                  en.kind === 'plastic-boss'
                    ? `👑 BOSS KO +${pts}!`
                    : `+${pts}${s.combo > 1 ? ` (x${s.combo})` : ''}`,
                color: '#fde047',
                life: 0.9,
                maxLife: 0.9,
              }, 24)
              const prevCombo = s.combo
              s.combo = Math.min(8, s.combo + 1)
              if (!s.tripleComboGranted && prevCombo < 5 && s.combo >= 5) {
                s.tripleComboGranted = true
                s.tripleTime = Math.max(s.tripleTime, 5.0)
                pushCapped(s.popups, {
                  x: sx,
                  y: sy - 42,
                  text: '⚡ TRIPLE SPREAD! (x5)',
                  color: '#facc15',
                  life: 1.0,
                  maxLife: 1.0,
                }, 24)
              }
              const sparkCount = en.kind === 'plastic-boss' ? 20 : 10
              for (let k = 0; k < sparkCount; k++) {
                const angK = (k / sparkCount) * Math.PI * 2 + Math.random() * 0.4
                const spd = 85 + Math.random() * 120
                pushCapped(s.sparks, {
                  x: en.x,
                  y: en.y,
                  vx: Math.cos(angK) * spd,
                  vy: Math.sin(angK) * spd,
                  life: 0.5,
                  color: k % 2 === 0 ? '#facc15' : '#38bdf8',
                }, 120)
              }
              playChallanStamp()
              playSuccess(s.combo)
            }
            break
          }
        }
      }

      if (!hitAny) {
        if (s.combo > 1) {
          s.combo = Math.max(1, s.combo - 2)
        }
        pushCapped(s.popups, {
          x: mx,
          y: my - 12,
          text: 'OOPS!',
          color: '#fca5a5',
          life: 0.55,
          maxLife: 0.55,
        }, 24)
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
        if (s.hitstop > 0) {
          s.hitstop = Math.max(0, s.hitstop - dt)
        } else {
          s.timeLeft = Math.max(0, s.timeLeft - dt)
          if (s.tripleTime > 0) s.tripleTime = Math.max(0, s.tripleTime - dt)
          if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 1.8)
          if (s.turretRecoil > 0) s.turretRecoil = Math.max(0, s.turretRecoil - dt * 6)

          // Spawn floating ⚡ TRIPLE powerup orb cleanly
          s.tripleOrbTimer -= dt
          if (s.tripleOrbTimer <= 0) {
            s.tripleOrbTimer = 11.5
            s.enemies.push({
              kind: 'triple-orb',
              x: 90 + Math.random() * (W - 180),
              y: -26,
              wobble: Math.random() * 6,
              radius: 24,
              speed: 54,
              points: 40,
              hp: 1,
              maxHp: 1,
            })
          }

          // Mid-round Plastic King Boss wave!
          if (!s.bossSpawned && s.timeLeft <= 13) {
            s.bossSpawned = true
            s.enemies.push({
              kind: 'plastic-boss',
              x: W / 2,
              y: -36,
              wobble: 0.5,
              radius: 38,
              speed: 30,
              points: 250,
              hp: 3,
              maxHp: 3,
            })
            s.popups.push({
              x: W / 2,
              y: 66,
              text: '👑 PLASTIC KING BOSS INCOMING!',
              color: '#e879f9',
              life: 1.4,
              maxLife: 1.4,
            })
          }

          s.spawnTimer -= dt
          if (s.spawnTimer <= 0) {
            const pace = Math.max(0.55, 1.15 - (ROUND_SECONDS - s.timeLeft) * 0.022)
            s.spawnTimer = pace
            const types = [
              { kind: 'polythene', radius: 25, speed: 58, points: 25, hp: 1, maxHp: 1 },
              { kind: 'cup-bot', radius: 23, speed: 70, points: 35, hp: 1, maxHp: 1 },
              { kind: 'litter-imp', radius: 26, speed: 82, points: 45, hp: 1, maxHp: 1 },
            ]
            const pick = types[Math.floor(Math.random() * types.length)]
            s.enemies.push({
              x: 68 + Math.random() * (W - 136),
              y: -24,
              wobble: Math.random() * 6,
              ...pick,
            })
          }

          // Update animated litter-bugs & orbs approaching the landmark!
          for (let i = s.enemies.length - 1; i >= 0; i--) {
            const en = s.enemies[i]
            en.y += en.speed * dt
            en.x += Math.sin(now * 0.004 + en.wobble) * (en.kind === 'plastic-boss' ? 42 : 28) * dt
            en.x = Math.max(44, Math.min(W - 44, en.x))
            if (en.y > H - 72) {
              s.enemies.splice(i, 1)
              if (en.kind !== 'triple-orb') {
                s.shields = Math.max(0, s.shields - 1)
                s.combo = 1
                s.shake = 0.6
                s.hitstop = 0.045
                s.popups.push({
                  x: en.x,
                  y: H - 90,
                  text: '🛡️ HIT!',
                  color: '#ef4444',
                  life: 0.9,
                  maxLife: 0.9,
                })
                playFail()
              }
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
              tripleTime: s.tripleTime,
            })
          }
        }
      }

      ctx.save()
      if (s.shake > 0) {
        ctx.translate((Math.random() - 0.5) * s.shake * 14, (Math.random() - 0.5) * s.shake * 10)
      }

      // Draw Cached Sky + Twinkling Stars + Skyline
      ctx.fillStyle = skyGrad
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
      drawCityMonument(ctx, city.id, mx, H, now)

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
      ctx.fillText(city.landmark?.name || `${city.name} Landmark`, mx, H - 24)

      // Rotating Defender Turret at (W/2, H-96) with golden Triple-Chappal aura!
      ctx.save()
      const kickDist = s.turretRecoil * 6
      ctx.translate(
        mx - Math.cos(s.aimAngle) * kickDist,
        H - 96 - Math.sin(s.aimAngle) * kickDist,
      )
      if (s.tripleTime > 0) {
        const auraR = 25 + Math.sin(now * 0.018) * 3
        ctx.fillStyle = 'rgba(250, 204, 21, 0.25)'
        ctx.beginPath()
        ctx.arc(0, 0, auraR, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#facc15'
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.arc(0, 0, auraR, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.fillStyle = '#1f2937'
      ctx.beginPath()
      ctx.arc(0, 0, 17, 0, Math.PI * 2)
      ctx.fill()
      ctx.rotate(s.aimAngle)
      ctx.fillStyle = '#38bdf8'
      ctx.strokeStyle = '#111827'
      ctx.lineWidth = 2.5
      ctx.fillRect(2, -9, 26, 7)
      ctx.strokeRect(2, -9, 26, 7)
      ctx.fillStyle = '#ff9933'
      ctx.fillRect(2, 2, 26, 7)
      ctx.strokeRect(2, 2, 26, 7)
      ctx.fillStyle = '#046a38'
      ctx.beginPath()
      ctx.arc(0, 0, 11, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()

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

      // Procedural Animated Litter-Bug Sprites!
      for (const en of s.enemies) {
        drawLitterBugSprite(ctx, en, now)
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
        const age = (p.maxLife || 0.9) - p.life
        const popScale = age < 0.12 ? 1 + (0.12 - age) * 2.5 : 1
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.scale(popScale, popScale)
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.4))
        ctx.font = '900 16px system-ui'
        ctx.textAlign = 'center'
        ctx.fillStyle = '#111827'
        ctx.fillText(p.text, 1.5, 1.5)
        ctx.fillStyle = p.color
        ctx.fillText(p.text, 0, 0)
        ctx.restore()
      }

      ctx.restore()
    }

    rafId = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('keydown', onKeyDown)
      cv.removeEventListener('pointerdown', handleFire)
    }
  }, [city.id, city.name, city.landmark?.name])

  const summaryMatch = lastRoundInfo?.gameId === 'landmark' ? lastRoundInfo : null

  return (
    <div className="relative bg-slate-950">
      <canvas
        ref={canvasRef}
        width={760}
        height={400}
        className="aspect-[19/10] w-full touch-none select-none cursor-crosshair bg-slate-900"
      />

      {phase === 'playing' && (
        <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-1.5 text-[10px] font-black sm:text-xs">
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
            {hud.tripleTime > 0 && (
              <span className="rounded-lg border-2 border-ink bg-amber-300 px-2 py-0.5 text-ink animate-pulse sm:px-2.5 sm:py-1">
                ⚡ TRIPLE {hud.tripleTime.toFixed(1)}s
              </span>
            )}
          </div>
          <div className="pointer-events-auto flex items-center gap-1.5">
            <span className="rounded-lg border-2 border-ink bg-saffron px-2 py-0.5 text-ink sm:px-2.5 sm:py-1">
              Shields: {'🛡️'.repeat(Math.max(0, hud.shields)) || '💔'}
            </span>
            <button
              type="button"
              onClick={togglePause}
              className="cursor-pointer rounded-lg border-2 border-ink bg-white px-2 py-0.5 text-ink hover:bg-cream sm:px-2.5 sm:py-1"
              aria-label="Pause game"
            >
              ⏸
            </button>
          </div>
        </div>
      )}

      {/* First-3s Non-Blocking Aim/Fire Hint (clears wrapped Shields row on mobile, monument & turret) */}
      {phase === 'playing' && hud.timeLeft > ROUND_SECONDS - 3 && (
        <div className="pointer-events-none absolute top-[72px] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-ink bg-saffron/95 px-3 py-1 text-[10px] font-black uppercase text-ink shadow-[2px_2px_0_#111] animate-pulse sm:top-12 sm:text-xs">
          Tap / Click Anywhere to Fire 🩴
        </div>
      )}

      {phase === 'paused' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/75 px-4 text-center backdrop-blur-xs">
          <span className="-skew-x-6 rounded-lg border-2 border-ink bg-amber-300 px-4 py-1 text-xs font-black uppercase text-ink">
            Game Paused
          </span>
          <h3 className="mt-2 text-3xl font-black text-white">Chappal &amp; Challan ⏸</h3>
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

      {phase === 'intro' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/65 px-4 text-center backdrop-blur-[2px]">
          <span className="mb-2 -skew-x-6 rounded-lg border-2 border-ink bg-sky-300 px-3 py-1 text-[11px] font-black uppercase text-ink">
            Heritage Zone · Chappal &amp; Challan
          </span>
          <h3 className="text-3xl font-black text-white drop-shadow-[3px_3px_0_#111] sm:text-4xl">
            Chappal &amp; Challan 🩴
          </h3>
          <p className="mt-2 max-w-md text-xs font-bold text-cream sm:text-sm">
            Tap falling animated litter-bugs &amp; the Plastic King Boss to aim your{' '}
            <strong>Chappal &amp; Water-Cannon Turret</strong> before they trash{' '}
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
            {summaryMatch
              ? summaryMatch.xpEarned > 0
                ? ` · +${summaryMatch.xpEarned} XP${summaryMatch.streak >= 2 ? ` (🔥x${summaryMatch.streak})` : ''}`
                : ' · 0 XP earned'
              : ''}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={startGame}
              className="-skew-x-6 cursor-pointer rounded-xl border-[3px] border-ink bg-sky-400 px-7 py-2.5 text-sm font-black uppercase text-ink shadow-[4px_4px_0_#111]"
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

export default LandmarkDefenseGame
