import { sanitizeText } from '../services/authService.js'

function clampInt(val, min, max, fallback = min) {
  const n = Number(val)
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, Math.round(n)))
}

function safeSlug(value) {
  return String(value || 'india')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'india'
}

function combinedRankScore(entry) {
  if (!entry) return 0
  return Math.round((Number(entry.cleanlinessScore) || 0) * 10 + (Number(entry.citizenPoints) || 0))
}

/**
 * Pure, PII-free data model builder for the shareable PNG City Scorecard.
 * Never includes fullName, email, or password fields.
 */
export function buildScorecardModel({
  city,
  rankedCities = [],
  level = 1,
  maxLevel = 50,
  tierLabel = 'Swachh Citizen',
  stars = 0,
  streakDays = 0,
  userId = '',
  shareOrigin = 'https://swachh-bharat-quest.vercel.app',
} = {}) {
  const cityId = safeSlug(city?.id || city?.name || 'india')
  const cityName = sanitizeText(city?.name || 'India', 30) || 'India'
  const state = sanitizeText(city?.state || 'India', 32) || 'India'
  const nickname = sanitizeText(city?.nickname || 'Swachh City', 36) || 'Swachh City'
  const stats = city?.stats || {}

  const cleanlinessScore = clampInt(stats.cleanlinessScore, 0, 100, 0)
  const wasteSegregationRate = clampInt(stats.wasteSegregationRate, 0, 100, 0)
  const waterConservationScore = clampInt(stats.waterConservationScore, 0, 100, 0)
  const publicParticipation = clampInt(stats.publicParticipation, 0, 100, 0)

  const rankIdx = rankedCities.findIndex((entry) => entry?.id === city?.id)
  const rank = rankIdx >= 0 ? rankIdx + 1 : 0
  const entry = rankIdx >= 0 ? rankedCities[rankIdx] : null
  const citizenPoints = clampInt(entry?.citizenPoints, 0, 100000000, 0)

  let rivalryLine = 'Play mini-games to climb India’s Swachh Rankings!'
  if (rank === 1 && rankedCities.length > 1) {
    const lead = Math.max(0, combinedRankScore(rankedCities[0]) - combinedRankScore(rankedCities[1]))
    const runnerUp = sanitizeText(rankedCities[1]?.name || '#2', 22)
    rivalryLine =
      lead === 0
        ? `Defending #1 (tied on pts with ${runnerUp})`
        : `Defending #1 — leads #2 ${runnerUp} by +${lead} pts`
  } else if (rank > 1) {
    const ahead = rankedCities[rankIdx - 1]
    const gap = Math.max(0, combinedRankScore(ahead) - combinedRankScore(entry))
    const aheadName = sanitizeText(ahead?.name || `#${rank - 1}`, 22)
    rivalryLine =
      gap === 0
        ? `Tied with #${rank - 1} ${aheadName} — 1 win overtakes!`
        : `Chasing #${rank - 1} ${aheadName} (${gap} rank pts behind)`
  }

  const safeUserId = String(userId || '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 20)

  const cleanOrigin = String(shareOrigin || 'https://swachh-bharat-quest.vercel.app')
    .replace(/^https?:\/\//, '')
    .replace(/\/+$/, '')
    .slice(0, 48)

  const clampedStreak = clampInt(streakDays, 0, 3650, 0)
  const streakBadge =
    clampedStreak >= 7
      ? `🔥 ${clampedStreak}d STREAK LEGEND`
      : clampedStreak >= 3
        ? `🔥 ${clampedStreak}d STREAK CHAMPION`
        : clampedStreak > 0
          ? `🔥 ${clampedStreak}d ACTIVE STREAK`
          : ''

  return {
    cityId,
    cityName,
    state,
    nickname,
    rank,
    cleanlinessScore,
    wasteSegregationRate,
    waterConservationScore,
    publicParticipation,
    level: clampInt(level, 1, maxLevel, 1),
    maxLevel: clampInt(maxLevel, 1, 100, 50),
    tierLabel: sanitizeText(tierLabel || 'Swachh Citizen', 28) || 'Swachh Citizen',
    stars: clampInt(stars, 0, 3, 0),
    citizenPoints,
    streakDays: clampedStreak,
    streakBadge,
    rivalryLine,
    handle: safeUserId ? `@${safeUserId}` : '',
    originLabel: cleanOrigin || 'swachh-bharat-quest.vercel.app',
    filename: `swachh-${cityId}-scorecard.png`,
    highScores: [
      { label: 'Galli Race 3D', value: `${clampInt(city?.kaleshBestScore, 0, 999999, 0)} pts` },
      { label: 'Batti Tod Mat', value: `${clampInt(city?.trafficBestScore, 0, 999999, 0)} pts` },
      { label: 'Chappal & Challan', value: `${clampInt(city?.defenseBestScore, 0, 999999, 0)} pts` },
      { label: 'Gaadiwala Aaya!', value: `${clampInt(city?.kachraGaadiBestScore, 0, 999, 0)} bags` },
      { label: 'Nala Safai Rush', value: `${clampInt(city?.nalaBlitzBestCleared, 0, 4, 0)}/4` },
      { label: 'Swachh Tamasha', value: `${clampInt(city?.civicBestScore, 0, 5, 0)}/5` },
    ],
  }
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function renderScorecardCanvas(model) {
  const W = 1080
  const H = 1350
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D unavailable')

  // Background — warm Indian cream + subtle dots
  ctx.fillStyle = '#FFF8EC'
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = 'rgba(224, 122, 22, 0.08)'
  for (let y = 36; y < H; y += 52) {
    for (let x = 36; x < W; x += 52) {
      ctx.beginPath()
      ctx.arc(x, y, 3, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Main neo-brutalist card shadow & frame
  const pad = 54
  const cardW = W - pad * 2
  const cardH = H - pad * 2
  drawRoundedRect(ctx, pad + 14, pad + 14, cardW, cardH, 46)
  ctx.fillStyle = '#1F2A24'
  ctx.fill()

  drawRoundedRect(ctx, pad, pad, cardW, cardH, 46)
  ctx.fillStyle = '#FFFFFF'
  ctx.fill()
  ctx.lineWidth = 10
  ctx.strokeStyle = '#1F2A24'
  ctx.stroke()

  // Clip inner tricolor ribbon cleanly
  ctx.save()
  drawRoundedRect(ctx, pad + 5, pad + 5, cardW - 10, cardH - 10, 41)
  ctx.clip()
  ctx.fillStyle = '#FF9933'
  ctx.fillRect(pad, pad, cardW / 3, 28)
  ctx.fillStyle = '#FFF8EC'
  ctx.fillRect(pad + cardW / 3, pad, cardW / 3, 28)
  ctx.fillStyle = '#046A38'
  ctx.fillRect(pad + (cardW * 2) / 3, pad, cardW / 3 + 4, 28)
  ctx.restore()

  // Header badge row
  ctx.font = '900 28px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillStyle = '#046A38'
  ctx.textAlign = 'left'
  ctx.fillText('SWACHH BHARAT QUEST', pad + 52, pad + 96)

  const rankBadgeText = model.rank > 0 ? `RANK #${model.rank} INDIA` : 'SWACHH CITY'
  drawRoundedRect(ctx, W - pad - 310, pad + 56, 258, 56, 28)
  ctx.fillStyle = '#FF9933'
  ctx.fill()
  ctx.lineWidth = 5
  ctx.strokeStyle = '#1F2A24'
  ctx.stroke()
  ctx.font = '900 24px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillStyle = '#1F2A24'
  ctx.textAlign = 'center'
  ctx.fillText(rankBadgeText, W - pad - 181, pad + 93, 232)

  // City Title + State + Nickname
  ctx.textAlign = 'center'
  ctx.font = '900 84px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillStyle = '#1F2A24'
  ctx.fillText(model.cityName.toUpperCase(), W / 2, pad + 218, cardW - 110)

  ctx.font = '700 28px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillStyle = '#4B5563'
  ctx.fillText(`${model.state} · ${model.nickname}`, W / 2, pad + 260, cardW - 120)

  if (model.streakBadge) {
    drawRoundedRect(ctx, W / 2 - 205, pad + 282, 410, 38, 19)
    ctx.fillStyle = model.streakDays >= 3 ? '#F97316' : '#FEF3C7'
    ctx.fill()
    ctx.lineWidth = 4
    ctx.strokeStyle = '#1F2A24'
    ctx.stroke()
    ctx.font = '900 19px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    ctx.fillStyle = model.streakDays >= 3 ? '#FFFFFF' : '#1F2A24'
    ctx.fillText(model.streakBadge, W / 2, pad + 308, 382)
  }

  // Central Cleanliness Arc Gauge (sized to clear the streak badge cleanly)
  const cx = W / 2
  const cy = pad + 474
  const radius = 128
  const gaugeColor =
    model.cleanlinessScore >= 75
      ? '#046A38'
      : model.cleanlinessScore >= 45
        ? '#E07A16'
        : '#DC2626'

  ctx.beginPath()
  ctx.arc(cx, cy, radius, Math.PI * 0.75, Math.PI * 2.25)
  ctx.lineWidth = 26
  ctx.lineCap = 'round'
  ctx.strokeStyle = '#F5E6CC'
  ctx.stroke()

  const span = Math.PI * 1.5
  const pct = Math.max(0.02, model.cleanlinessScore / 100)
  ctx.beginPath()
  ctx.arc(cx, cy, radius, Math.PI * 0.75, Math.PI * 0.75 + span * pct)
  ctx.lineWidth = 26
  ctx.lineCap = 'round'
  ctx.strokeStyle = gaugeColor
  ctx.stroke()

  ctx.font = '900 78px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillStyle = gaugeColor
  ctx.fillText(`${model.cleanlinessScore}%`, cx, cy + 16)
  ctx.font = '800 22px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillStyle = '#1F2A24'
  ctx.fillText('CLEANLINESS', cx, cy + 54)

  // Stars & Level Pill beneath gauge
  const starStr = `${'★'.repeat(model.stars)}${'☆'.repeat(3 - model.stars)}`
  ctx.font = '900 34px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillStyle = '#E07A16'
  ctx.fillText(starStr, cx, cy + 114)

  drawRoundedRect(ctx, cx - 220, cy + 136, 440, 56, 28)
  ctx.fillStyle = '#046A38'
  ctx.fill()
  ctx.lineWidth = 5
  ctx.strokeStyle = '#1F2A24'
  ctx.stroke()
  ctx.font = '900 25px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillStyle = '#FFFFFF'
  ctx.fillText(`LEVEL ${model.level}/${model.maxLevel} · ${model.tierLabel}`, cx, cy + 173, 404)

  // 4 Key Metric Chips
  const metrics = [
    { label: 'CITIZEN PTS', value: model.citizenPoints.toLocaleString('en-IN'), color: '#046A38' },
    { label: 'WASTE SEG', value: `${model.wasteSegregationRate}%`, color: '#0F8A4D' },
    { label: 'CIVIC SENSE', value: `${model.publicParticipation}%`, color: '#E07A16' },
    { label: 'STREAK', value: `${model.streakDays}d`, color: '#C2410C' },
  ]
  const chipY = pad + 686
  const chipGap = 18
  const chipW = (cardW - 104 - chipGap * 3) / 4
  metrics.forEach((m, idx) => {
    const mx = pad + 52 + idx * (chipW + chipGap)
    drawRoundedRect(ctx, mx, chipY, chipW, 108, 22)
    ctx.fillStyle = '#FFF8EC'
    ctx.fill()
    ctx.lineWidth = 4
    ctx.strokeStyle = '#1F2A24'
    ctx.stroke()
    ctx.textAlign = 'center'
    ctx.font = '900 34px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    ctx.fillStyle = m.color
    ctx.fillText(m.value, mx + chipW / 2, chipY + 54, chipW - 16)
    ctx.font = '800 17px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    ctx.fillStyle = '#4B5563'
    ctx.fillText(m.label, mx + chipW / 2, chipY + 86, chipW - 16)
  })

  // Arcade High Scores 2x3 Grid (spaced cleanly above rivalry strip & footer)
  const gridY = chipY + 126
  ctx.textAlign = 'left'
  ctx.font = '900 22px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillStyle = '#1F2A24'
  ctx.fillText('ARCADE BEST SCORES', pad + 56, gridY + 26)

  const cellGap = 16
  const cellW = (cardW - 104 - cellGap) / 2
  const cellH = 60
  model.highScores.forEach((item, idx) => {
    const col = idx % 2
    const row = Math.floor(idx / 2)
    const gx = pad + 52 + col * (cellW + cellGap)
    const gy = gridY + 38 + row * (cellH + 10)
    drawRoundedRect(ctx, gx, gy, cellW, cellH, 16)
    ctx.fillStyle = '#F5E6CC'
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = 'rgba(31, 42, 36, 0.28)'
    ctx.stroke()
    ctx.textAlign = 'left'
    ctx.font = '800 22px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    ctx.fillStyle = '#1F2A24'
    ctx.fillText(item.label, gx + 20, gy + 38, cellW - 155)
    ctx.textAlign = 'right'
    ctx.font = '900 24px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    ctx.fillStyle = '#046A38'
    ctx.fillText(item.value, gx + cellW - 20, gy + 38, 130)
  })

  // Rivalry Strip (12.5px below Row 2, 16px above footer!)
  const rivalryY = gridY + 254
  drawRoundedRect(ctx, pad + 52, rivalryY, cardW - 104, 62, 18)
  ctx.fillStyle = '#FEF3C7'
  ctx.fill()
  ctx.lineWidth = 4
  ctx.strokeStyle = '#E07A16'
  ctx.stroke()
  ctx.textAlign = 'center'
  ctx.font = '800 23px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillStyle = '#1F2A24'
  ctx.fillText(model.rivalryLine, W / 2, rivalryY + 39, cardW - 136)

  // Bottom CTA Bar (24px inside bottom border)
  const footerY = H - pad - 96
  drawRoundedRect(ctx, pad + 52, footerY, cardW - 104, 72, 20)
  ctx.fillStyle = '#1F2A24'
  ctx.fill()
  ctx.textAlign = 'left'
  ctx.font = '800 24px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillStyle = '#FF9933'
  ctx.fillText(model.handle || 'Play Free · Open Source', pad + 82, footerY + 45, 360)
  ctx.textAlign = 'right'
  ctx.font = '800 22px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillStyle = '#FFFFFF'
  ctx.fillText(model.originLabel, W - pad - 82, footerY + 45, 420)

  return canvas
}

/**
 * Generates a 1080x1350 PNG scorecard and shares it via Web Share API on mobile
 * or falls back cleanly to a browser file download.
 */
export async function shareOrDownloadScorecardPng(model) {
  const canvas = renderScorecardCanvas(model)
  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result)
      else reject(new Error('Could not export PNG scorecard.'))
    }, 'image/png')
  })

  if (typeof File === 'function' && typeof navigator !== 'undefined' && navigator.share && navigator.canShare) {
    try {
      const file = new File([blob], model.filename, { type: 'image/png' })
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `${model.cityName} — Swachh Bharat Quest Scorecard`,
          text: `${model.cityName} is ${model.cleanlinessScore}% Clean (L${model.level}/${model.maxLevel})!`,
        })
        return 'shared'
      }
    } catch (err) {
      if (err?.name === 'AbortError') return 'cancelled'
      // Fall through to standard file download on share rejection.
    }
  }

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = model.filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
  return 'downloaded'
}
