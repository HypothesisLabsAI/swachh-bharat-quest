// Procedural Canvas 2D monument silhouettes for all 16 starter Indian cities
// inside Chappal & Challan. Custom cities fall back to the Heritage Arch!

export const MONUMENT_CITY_IDS = [
  'jaipur',
  'indore',
  'varanasi',
  'kolkata',
  'kochi',
  'bengaluru',
  'pune',
  'chennai',
  'mumbai',
  'delhi',
  'hyderabad',
  'lucknow',
  'surat',
  'bhopal',
  'ahmedabad',
  'chandigarh',
]

export function drawCityMonument(ctx, cityId, mx, H, now = 0) {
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
    ctx.fill()
    ctx.beginPath()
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
    ctx.fill()
    ctx.beginPath()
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

  if (cityId === 'mumbai') {
    // Gateway of India (Grand basalt arch + twin domed turrets + Arabian Sea)
    ctx.fillStyle = '#0284c7'
    ctx.fillRect(mx - 148, H - 82, 296, 10)
    ctx.fillStyle = '#b45309'
    ctx.fillRect(mx - 98, H - 156, 196, 78)
    ctx.fillRect(mx - 122, H - 142, 28, 64)
    ctx.fillRect(mx + 94, H - 142, 28, 64)
    ctx.fillStyle = '#d97706'
    ctx.fillRect(mx - 58, H - 178, 116, 26)
    ctx.fillStyle = '#fbbf24'
    for (const [dx, dy, r] of [[0, -178, 22], [-108, -142, 16], [108, -142, 16]]) {
      ctx.beginPath()
      ctx.arc(mx + dx, H + dy, r, Math.PI, 0)
      ctx.closePath()
      ctx.fill()
    }
    ctx.fillStyle = '#1e293b'
    ctx.beginPath()
    ctx.arc(mx, H - 118, 30, Math.PI, 0)
    ctx.closePath()
    ctx.fill()
    ctx.fillRect(mx - 30, H - 118, 60, 40)
    return
  }

  if (cityId === 'delhi') {
    // India Gate Triumphal Arch + Eternal Flame Glow
    ctx.fillStyle = '#c2410c'
    ctx.fillRect(mx - 74, H - 196, 148, 124)
    ctx.fillStyle = '#ea580c'
    ctx.fillRect(mx - 84, H - 208, 168, 16)
    ctx.fillRect(mx - 62, H - 220, 124, 14)
    ctx.fillStyle = '#fed7aa'
    ctx.fillRect(mx - 70, H - 196, 140, 6)
    ctx.fillStyle = '#1e293b'
    ctx.beginPath()
    ctx.arc(mx, H - 128, 34, Math.PI, 0)
    ctx.closePath()
    ctx.fill()
    ctx.fillRect(mx - 34, H - 128, 68, 56)
    const flame = 0.65 + Math.sin(now * 0.012) * 0.35
    ctx.fillStyle = `rgba(251, 191, 36, ${flame})`
    ctx.beginPath()
    ctx.arc(mx, H - 134, 7, 0, Math.PI * 2)
    ctx.fill()
    return
  }

  if (cityId === 'hyderabad') {
    // Iconic Charminar (4 slender minarets + double arched square)
    ctx.fillStyle = '#e7e5e4'
    ctx.fillRect(mx - 74, H - 150, 148, 78)
    for (const mxPos of [-76, -34, 34, 76]) {
      const h = Math.abs(mxPos) > 50 ? 132 : 114
      ctx.fillStyle = '#d6d3d1'
      ctx.fillRect(mx + mxPos - 9, H - 72 - h, 18, h)
      ctx.fillStyle = '#14b8a6'
      ctx.beginPath()
      ctx.arc(mx + mxPos, H - 72 - h, 11, Math.PI, 0)
      ctx.fill()
      ctx.fillStyle = '#fef08a'
      ctx.fillRect(mx + mxPos - 12, H - 72 - h + 30, 24, 5)
    }
    ctx.fillStyle = '#44403c'
    ctx.beginPath()
    ctx.arc(mx, H - 108, 22, Math.PI, 0)
    ctx.fillRect(mx - 22, H - 108, 44, 36)
    ctx.fill()
    return
  }

  if (cityId === 'lucknow') {
    // Bara Imambara Nawabi Facade with Scalloped Arches & Rooftop Chhatris
    ctx.fillStyle = '#f59e0b'
    ctx.fillRect(mx - 126, H - 134, 252, 62)
    ctx.fillStyle = '#fbbf24'
    ctx.fillRect(mx - 110, H - 152, 220, 20)
    ctx.fillStyle = '#fef3c7'
    for (const ox of [-92, 0, 92]) {
      ctx.beginPath()
      ctx.arc(mx + ox, H - 152, ox === 0 ? 22 : 14, Math.PI, 0)
      ctx.fill()
    }
    ctx.fillStyle = '#78350f'
    for (const ax of [-82, -42, 0, 42, 82]) {
      ctx.beginPath()
      ctx.arc(mx + ax, H - 96, ax === 0 ? 18 : 12, Math.PI, 0)
      ctx.fillRect(mx + ax - (ax === 0 ? 18 : 12), H - 96, ax === 0 ? 36 : 24, 24)
      ctx.fill()
    }
    return
  }

  if (cityId === 'surat') {
    // Sparkling Diamond Arch over Tapi Riverfront
    ctx.fillStyle = '#0891b2'
    ctx.fillRect(mx - 148, H - 82, 296, 10)
    ctx.strokeStyle = '#38bdf8'
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.arc(mx, H - 80, 112, Math.PI, 0)
    ctx.stroke()
    ctx.fillStyle = '#67e8f9'
    ctx.beginPath()
    ctx.moveTo(mx, H - 208)
    ctx.lineTo(mx + 34, H - 166)
    ctx.lineTo(mx, H - 124)
    ctx.lineTo(mx - 34, H - 166)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#e0f2fe'
    ctx.lineWidth = 2.5
    ctx.stroke()
    return
  }

  if (cityId === 'bhopal') {
    // Upper Lake (Bhojtal) Lakeside Chhatri Pavilion + Shimmering Water
    ctx.fillStyle = '#0d9488'
    ctx.fillRect(mx - 148, H - 84, 296, 12)
    ctx.fillStyle = '#d6d3d1'
    ctx.fillRect(mx - 110, H - 102, 220, 18)
    for (const px of [-68, 0, 68]) {
      ctx.fillStyle = '#f5f5f4'
      ctx.fillRect(mx + px - 18, H - 144, 36, 42)
      ctx.fillStyle = '#10b981'
      ctx.beginPath()
      ctx.arc(mx + px, H - 144, px === 0 ? 28 : 20, Math.PI, 0)
      ctx.fill()
      ctx.fillStyle = '#0f766e'
      ctx.fillRect(mx + px - 8, H - 134, 16, 32)
    }
    return
  }

  if (cityId === 'ahmedabad') {
    // Sabarmati Atal Footbridge Lattice Arch
    ctx.fillStyle = '#0284c7'
    ctx.fillRect(mx - 148, H - 92, 296, 20)
    ctx.fillStyle = '#f97316'
    ctx.fillRect(mx - 140, H - 104, 280, 12)
    ctx.strokeStyle = '#fb923c'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(mx - 136, H - 104)
    ctx.quadraticCurveTo(mx - 48, H - 196, mx, H - 132)
    ctx.quadraticCurveTo(mx + 48, H - 196, mx + 136, H - 104)
    ctx.stroke()
    ctx.strokeStyle = '#fef3c7'
    ctx.lineWidth = 2
    for (const side of [-1, 1]) {
      for (const t of [0.2, 0.35, 0.5, 0.65, 0.8]) {
        const omt = 1 - t
        const ax = side * (omt * omt * 136 + 2 * omt * t * 48)
        const ay = omt * omt * (H - 104) + 2 * omt * t * (H - 196) + t * t * (H - 132)
        ctx.beginPath()
        ctx.moveTo(mx + ax, H - 104)
        ctx.lineTo(mx + ax, ay)
        ctx.stroke()
      }
    }
    return
  }

  if (cityId === 'chandigarh') {
    // Iconic Modernist Open Hand Monument & Concrete Columns
    ctx.fillStyle = '#94a3b8'
    ctx.fillRect(mx - 118, H - 100, 236, 28)
    ctx.fillStyle = '#cbd5e1'
    ctx.fillRect(mx - 6, H - 178, 12, 78)
    ctx.fillStyle = '#8b5cf6'
    ctx.beginPath()
    ctx.arc(mx, H - 196, 20, 0, Math.PI, false)
    ctx.lineTo(mx - 34, H - 208)
    ctx.lineTo(mx - 12, H - 198)
    ctx.lineTo(mx, H - 218)
    ctx.lineTo(mx + 12, H - 198)
    ctx.lineTo(mx + 34, H - 208)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#e2e8f0'
    for (const bx of [-86, -54, 54, 86]) {
      ctx.fillRect(mx + bx - 6, H - 142, 12, 42)
    }
    return
  }

  // Default Heritage Arch Monument (custom & other Indian cities)
  ctx.fillStyle = '#c2410c'
  ctx.fillRect(mx - 125, H - 144, 24, 72)
  ctx.fillRect(mx + 101, H - 144, 24, 72)
  ctx.fillStyle = '#e07a16'
  ctx.fillRect(mx - 102, H - 126, 204, 54)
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
    ctx.closePath()
    ctx.fill()
    ctx.fillRect(mx + ox - 16, H - 92, 32, 20)
  }
}
