// Circular GPS radar minimap renderer for Galli Race 3D.
export function drawKaleshMinimap(canvas, { sim, pickups, obstacles, raceLength }) {
  if (!canvas || !sim || canvas.width < 8) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const size = canvas.width
  const cx = size / 2
  const cy = size / 2

  ctx.clearRect(0, 0, size, size)
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, cx - 3, 0, Math.PI * 2)
  ctx.clip()

  ctx.fillStyle = '#0f172a'
  ctx.fillRect(0, 0, size, size)

  ctx.fillStyle = '#334155'
  ctx.fillRect(cx - 18, 0, 36, size)
  ctx.strokeStyle = '#fbbf24'
  ctx.setLineDash([4, 4])
  ctx.beginPath()
  ctx.moveTo(cx, 0)
  ctx.lineTo(cx, size)
  ctx.stroke()
  ctx.setLineDash([])

  const scaleZ = 0.42
  const scaleX = 1.75

  for (const p of pickups) {
    if (!p.active) continue
    const dz = p.z - sim.pz
    if (dz > 25 || dz < -180) continue
    ctx.fillStyle =
      p.type === 'nimbu' || p.type === 'pichkari'
        ? '#ef4444'
        : p.type === 'chai'
          ? '#fbbf24'
          : p.type === 'chappal'
            ? '#38bdf8'
            : '#10b981'
    ctx.beginPath()
    ctx.arc(cx + p.x * scaleX, cy + 28 + dz * scaleZ, 2.7, 0, Math.PI * 2)
    ctx.fill()
  }

  for (const obs of obstacles) {
    if (obs.hit || obs.clearedByHorn) continue
    const odz = obs.z - sim.pz
    if (odz > 25 || odz < -180) continue
    ctx.fillStyle = obs.kind === 'cow' ? '#f8fafc' : obs.oncoming ? '#f97316' : '#facc15'
    ctx.fillRect(cx + obs.x * scaleX - 2.8, cy + 28 + odz * scaleZ - 2.8, 5.6, 5.6)
  }

  const rdz = sim.rivalZ - sim.pz
  if (rdz <= 40 && rdz >= -200) {
    ctx.fillStyle = '#ef4444'
    ctx.beginPath()
    ctx.arc(cx + sim.rivalX * scaleX, cy + 28 + rdz * scaleZ, 5, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 1.5
    ctx.stroke()
  }

  const fdz = -raceLength - sim.pz
  if (fdz > -200) {
    ctx.fillStyle = '#facc15'
    ctx.fillRect(cx - 18, cy + 28 + fdz * scaleZ, 36, 4)
  }

  ctx.fillStyle = '#22c55e'
  ctx.beginPath()
  ctx.moveTo(cx + sim.px * scaleX, cy + 20)
  ctx.lineTo(cx + sim.px * scaleX - 5.5, cy + 33)
  ctx.lineTo(cx + sim.px * scaleX + 5.5, cy + 33)
  ctx.closePath()
  ctx.fill()

  ctx.restore()
  ctx.strokeStyle = '#facc15'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(cx, cy, cx - 2, 0, Math.PI * 2)
  ctx.stroke()
}
