import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { CITY_ZONES, MAX_CITY_LEVEL, getLevelProgressFromXp } from '../engine/progressionEngine'
import { disposeThreeTree, getCityTheme } from '../game/swachhKaleshConfig'
import { hashString } from '../services/citySearchService'

// Build a city-distinct 3D landmark silhouette (Hawa Mahal, Howrah Span, Ghat Spire, Houseboat, etc.).
function buildCityMonument(cityId, baseColor, trimColor) {
  const group = new THREE.Group()
  const baseMat = new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.55 })
  const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.35 })

  if (cityId === 'jaipur') {
    // Stepped Pink Hawa Mahal palace wall + gold jharokha crown!
    const wall = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.6, 2.2), baseMat)
    wall.position.y = 1.8
    const upper = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.8, 1.8), baseMat)
    upper.position.y = 4.4
    const crown = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 1.5), trimMat)
    crown.position.y = 5.7
    group.add(wall, upper, crown)
  } else if (cityId === 'kolkata') {
    // Iconic Twin-Tower Bridge Gate spanning above the river!
    const pylonL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 5.2, 1.1), baseMat)
    pylonL.position.set(-2.8, 2.6, 0)
    const pylonR = new THREE.Mesh(new THREE.BoxGeometry(1.1, 5.2, 1.1), baseMat)
    pylonR.position.set(2.8, 2.6, 0)
    const span = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.9, 1.4), trimMat)
    span.position.set(0, 4.4, 0)
    const arch = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.2, 0.6), baseMat)
    arch.position.set(0, 5.3, 0)
    group.add(pylonL, pylonR, span, arch)
  } else if (cityId === 'varanasi') {
    // Tiered Ghat Steps + Temple Shikhara Spire!
    const ghat1 = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.0, 6.2), baseMat)
    ghat1.position.y = 0.5
    const ghat2 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.4, 4.2), baseMat)
    ghat2.position.y = 1.7
    const shikhara = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.6, 6), trimMat)
    shikhara.position.y = 4.2
    group.add(ghat1, ghat2, shikhara)
  } else if (cityId === 'kochi') {
    // Kerala Backwater Heritage Pavilion + arched Kettuvallam canopy!
    const deck = new THREE.Mesh(new THREE.BoxGeometry(6.0, 1.4, 4.6), baseMat)
    deck.position.y = 0.7
    const archRoof = new THREE.Mesh(
      new THREE.CylinderGeometry(1.9, 1.9, 5.4, 12, 1, false, 0, Math.PI),
      trimMat,
    )
    archRoof.rotation.z = Math.PI / 2
    archRoof.rotation.y = Math.PI / 2
    archRoof.position.y = 1.8
    group.add(deck, archRoof)
  } else {
    const monBase = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.8, 5.5), baseMat)
    monBase.position.y = 1.4
    const monDome = new THREE.Mesh(
      new THREE.SphereGeometry(2.1, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      trimMat,
    )
    monDome.position.y = 2.8
    group.add(monBase, monDome)
  }

  group.position.set(0, 0, -1)
  return group
}

// Positions of the 6 clickable zones in our miniature 3D city diorama.
const ZONE_POSITIONS = [
  { id: 'bazaar', x: -11, z: -7 },
  { id: 'colony', x: 11, z: -7 },
  { id: 'nala', x: 0, z: 12 },
  { id: 'landmark', x: 0, z: -1 },
  { id: 'ward', x: -11, z: 7 },
  { id: 'traffic', x: 11, z: 7 },
]

function CityHub3D({ city, onEnterZone }) {
  const mountRef = useRef(null)
  const onEnterZoneRef = useRef(onEnterZone)
  onEnterZoneRef.current = onEnterZone
  const [webglError, setWebglError] = useState('')
  const prog = getLevelProgressFromXp(city?.totalXp || 0)
  const zones = city?.zones || {}
  const activeHurdles = city?.activeHurdles || []
  const hurdleSet = new Set(activeHurdles.map((h) => h.zoneId))
  const avgClean =
    Object.values(zones).length > 0
      ? Math.round(Object.values(zones).reduce((a, b) => a + b, 0) / Object.values(zones).length)
      : city?.stats?.cleanlinessScore ?? 50
  // Bucket cleanliness to steps of 5 so minor changes don't constantly rebuild WebGL.
  const cleanBucket = Math.round(avgClean / 5) * 5
  const hurdleKey = activeHurdles.map((h) => h.zoneId).sort().join(',')

  useEffect(() => {
    const mount = mountRef.current
    if (!mount || !city) return undefined

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    } catch {
      setWebglError('WebGL unavailable — pick any zone game button below!')
      return undefined
    }

    const w = mount.clientWidth || 640
    const h = mount.clientHeight || 400
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(w, h)
    mount.innerHTML = ''
    mount.appendChild(renderer.domElement)

    const theme = getCityTheme(city.id)
    const seed = hashString(city.name.toLowerCase())
    const cleanRatio = Math.max(0, Math.min(1, avgClean / 100))

    const scene = new THREE.Scene()
    // Sky & smog visibly clear from gray-brown haze (dirty) -> vibrant bright blue (clean)!
    const skyDirty = new THREE.Color(0x64748b)
    const skyClean = new THREE.Color(0x7dd3fc)
    const skyColor = skyDirty.clone().lerp(skyClean, cleanRatio)
    scene.background = skyColor
    scene.fog = new THREE.FogExp2(skyColor.getHex(), 0.022 - cleanRatio * 0.015)

    const camera = new THREE.PerspectiveCamera(48, w / h, 0.5, 160)
    camera.position.set(0, 22, 28)
    camera.lookAt(0, 1, 0)

    scene.add(new THREE.HemisphereLight(0xfffbeb, 0x334155, 0.9 + cleanRatio * 0.35))
    const sun = new THREE.DirectionalLight(0xfff8dc, 0.7 + cleanRatio * 0.5)
    sun.position.set(18, 32, 16)
    scene.add(sun)

    // Base island slab (grass gets lusher as city gets cleaner!)
    const groundColor = new THREE.Color(0x78716c).lerp(new THREE.Color(0x16a34a), cleanRatio)
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(36, 2.2, 34),
      new THREE.MeshStandardMaterial({ color: groundColor, roughness: 0.9 }),
    )
    base.position.y = -1.1
    scene.add(base)

    // Cross road grid
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88 })
    const roadH = new THREE.Mesh(new THREE.PlaneGeometry(34, 4.2), roadMat)
    roadH.rotation.x = -Math.PI / 2
    roadH.position.set(0, 0.03, 2)
    const roadV = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 32), roadMat)
    roadV.rotation.x = -Math.PI / 2
    roadV.position.set(0, 0.03, 0)
    scene.add(roadH, roadV)

    // River / Nala strip along the bottom edge (turns murky brown -> sparkling aqua!)
    const waterColor = new THREE.Color(0x78716c).lerp(new THREE.Color(0x0ea5e9), cleanRatio)
    const river = new THREE.Mesh(
      new THREE.PlaneGeometry(35.8, 5.2),
      new THREE.MeshStandardMaterial({
        color: waterColor,
        roughness: 0.25,
        metalness: 0.2,
      }),
    )
    river.rotation.x = -Math.PI / 2
    river.position.set(0, 0.04, 13.5)
    scene.add(river)

    // Central City-Signature Landmark Monument!
    const monumentColor = new THREE.Color(0x78716c).lerp(new THREE.Color(theme.accentColor), cleanRatio)
    scene.add(buildCityMonument(city.id, monumentColor.getHex(), theme.truckTrim))

    // Shared building & nature geometries (reused cleanly + disposed together on cleanup!)
    const unitCubeGeo = new THREE.BoxGeometry(1, 1, 1)
    for (let i = 0; i < 20; i++) {
      const ang = (i / 20) * Math.PI * 2 + (seed % 7) * 0.2
      const rad = 7 + ((i * 3 + seed) % 9)
      const bx = Math.cos(ang) * rad * 1.15
      const bz = Math.sin(ang) * rad * 0.85 - 1
      if (Math.abs(bx) < 3.6 || Math.abs(bz - 2) < 3.2 || bz > 10.5) continue
      const bh = 2.5 + ((seed + i * 11) % 7)
      const col = theme.buildingColors[(seed + i) % theme.buildingColors.length]
      const b = new THREE.Mesh(
        unitCubeGeo,
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.65 }),
      )
      b.scale.set(2.4, bh, 2.4)
      b.position.set(bx, bh / 2, bz)
      scene.add(b)
    }

    // Trees grow more abundant as cleanliness increases (shared geometries!)
    const treeCount = Math.round(6 + cleanRatio * 20)
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.22, 1.3, 6)
    const crownGeo = new THREE.DodecahedronGeometry(0.95, 0)
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f })
    const leafMat = new THREE.MeshStandardMaterial({ color: theme.treeColor })
    for (let i = 0; i < treeCount; i++) {
      const tx = -15 + ((seed * 13 + i * 17) % 30)
      const tz = -13 + ((seed * 7 + i * 23) % 21)
      if (Math.abs(tx) < 3 || Math.abs(tz - 2) < 2.8) continue
      const trunk = new THREE.Mesh(trunkGeo, trunkMat)
      trunk.position.set(tx, 0.65, tz)
      const crown = new THREE.Mesh(crownGeo, leafMat)
      crown.position.set(tx, 1.9, tz)
      scene.add(trunk, crown)
    }

    // Visible garbage piles shrink & disappear as cleanliness rises!
    const trashCount = Math.round((1 - cleanRatio) * 26)
    if (trashCount > 0) {
      const trashGeo = new THREE.DodecahedronGeometry(0.6, 0)
      const trashMats = [0x44403c, 0x78350f, 0xdc2626, 0x7c2d12].map(
        (c) => new THREE.MeshStandardMaterial({ color: c }),
      )
      for (let i = 0; i < trashCount; i++) {
        const gx = -14 + ((seed * 19 + i * 29) % 28)
        const gz = -11 + ((seed * 11 + i * 13) % 22)
        const pile = new THREE.Mesh(trashGeo, trashMats[i % trashMats.length])
        const sc = 0.8 + (i % 3) * 0.3
        pile.scale.set(sc, sc, sc)
        pile.position.set(gx, 0.35, gz)
        scene.add(pile)
      }
    }

    // 6 Glowing Zone Beacons (pulsing red on active hurdles, emerald when clean!)
    const beacons = []
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()

    for (const zp of ZONE_POSITIONS) {
      const zScore = zones[zp.id] ?? 50
      const hasHurdle = hurdleSet.has(zp.id)
      const beaconColor = hasHurdle
        ? 0xef4444
        : zScore >= 75
          ? 0x10b981
          : zScore >= 50
            ? 0xf59e0b
            : 0xf97316

      const pin = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.15, 0),
        new THREE.MeshStandardMaterial({
          color: beaconColor,
          emissive: beaconColor,
          emissiveIntensity: 0.75,
        }),
      )
      pin.position.set(zp.x, 5.2, zp.z)
      pin.userData = { zoneId: zp.id }

      const ringGeo = new THREE.RingGeometry(1.4, 2.1, 24)
      ringGeo.rotateX(-Math.PI / 2)
      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({
          color: beaconColor,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
        }),
      )
      ring.position.set(zp.x, 0.14, zp.z)
      ring.userData = { zoneId: zp.id }
      scene.add(pin, ring)
      beacons.push({ pin, ring, hasHurdle, zoneId: zp.id })
    }

    const pickTargets = beacons.flatMap((b) => [b.pin, b.ring])

    // Tiny animated Kachra Gaadi cruising around the cross road!
    const miniVan = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.9, 2.3),
      new THREE.MeshStandardMaterial({ color: 0x046a38 }),
    )
    const miniCab = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.65, 0.8),
      new THREE.MeshStandardMaterial({ color: 0xff9933 }),
    )
    miniCab.position.set(0, 0.65, -0.5)
    miniVan.add(miniCab)
    miniVan.position.set(-10, 0.5, 2)
    scene.add(miniVan)

    function raycastZoneAtPointer(e) {
      const rect = renderer.domElement.getBoundingClientRect()
      if (!rect.width || !rect.height) return null
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const hits = raycaster.intersectObjects(pickTargets)
      return hits.length > 0 ? hits[0].object.userData.zoneId : null
    }

    function handleClick(e) {
      const zoneId = raycastZoneAtPointer(e)
      if (!zoneId) return
      const zone = CITY_ZONES.find((z) => z.id === zoneId)
      if (zone) onEnterZoneRef.current?.(zone)
    }

    function handlePointerMove(e) {
      const zoneId = raycastZoneAtPointer(e)
      renderer.domElement.style.cursor = zoneId ? 'pointer' : 'default'
    }

    renderer.domElement.style.cursor = 'default'
    renderer.domElement.addEventListener('click', handleClick)
    renderer.domElement.addEventListener('pointermove', handlePointerMove)

    const resizeObserver = new ResizeObserver(() => {
      if (!mount) return
      const nw = mount.clientWidth || 640
      const nh = mount.clientHeight || 400
      camera.aspect = nw / nh
      camera.updateProjectionMatrix()
      renderer.setSize(nw, nh)
    })
    resizeObserver.observe(mount)

    let rafId = 0
    const start = performance.now()
    function animate(now) {
      rafId = requestAnimationFrame(animate)
      const t = (now - start) * 0.001

      // Gentle orbiting drone camera over the miniature city!
      camera.position.x = Math.sin(t * 0.22) * 26
      camera.position.z = Math.cos(t * 0.22) * 26 + 2
      camera.position.y = 19 + Math.sin(t * 0.35) * 1.5
      camera.lookAt(0, 1.5, 1)

      // Move mini Kachra Gaadi across the city avenue
      const vanX = ((t * 5.5) % 34) - 17
      miniVan.position.x = vanX
      miniVan.rotation.y = Math.PI / 2

      // Pulse zone beacons
      for (const b of beacons) {
        b.pin.rotation.y = t * 1.8
        b.pin.position.y = 5.0 + Math.sin(t * 3 + b.pin.position.x) * 0.55
        const scale = b.hasHurdle ? 1 + Math.sin(t * 8) * 0.22 : 1
        b.ring.scale.set(scale, scale, 1)
      }

      renderer.render(scene, camera)
    }
    rafId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(rafId)
      renderer.domElement.removeEventListener('click', handleClick)
      renderer.domElement.removeEventListener('pointermove', handlePointerMove)
      resizeObserver.disconnect()
      disposeThreeTree(scene)
      renderer.dispose()
      renderer.domElement.remove()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city?.id, cleanBucket, hurdleKey])

  return (
    <div className="relative flex flex-col">
      {webglError ? (
        <div className="flex h-[320px] items-center justify-center bg-slate-900 text-sm font-bold text-white">
          {webglError}
        </div>
      ) : (
        <div ref={mountRef} className="h-[340px] w-full sm:h-[380px]" />
      )}

      {/* Top overlay bar — single flex row so badges never collide on mobile */}
      <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex flex-wrap items-start justify-between gap-1.5 sm:inset-x-3 sm:top-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-lg border-2 border-ink bg-saffron px-2 py-0.5 text-[10px] font-black uppercase text-ink shadow-[2px_2px_0_#111] sm:px-2.5 sm:py-1 sm:text-[11px]">
            Mera Shehar 3D · {city.name} ({avgClean}% Clean)
          </span>
          <span className={`rounded-lg border-2 border-ink px-2 py-0.5 text-[10px] font-black shadow-[2px_2px_0_#111] sm:px-2.5 sm:py-1 sm:text-[11px] ${prog.tier.bgClass} ${prog.tier.textClass}`}>
            L{prog.level}/{MAX_CITY_LEVEL} · {prog.tier.label}
          </span>
        </div>

        <span className="rounded-lg border-2 border-ink bg-slate-950/80 px-2 py-0.5 text-[10px] font-black text-cream backdrop-blur-xs sm:px-2.5 sm:py-1">
          {activeHurdles.length > 0
            ? `⚠️ ${activeHurdles.length} Hurdle${activeHurdles.length === 1 ? '' : 's'}`
            : '✅ All 6 Zones Clear'}
        </span>
      </div>

      {/* Quick Zone Launcher Dock right inside the 3D window! */}
      <div className="border-t-[3px] border-ink bg-cream p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-black uppercase text-ink/70">
          <span>Click a 3D beacon or pick any zone game to play right here:</span>
          {activeHurdles.length > 0 && (
            <span className="text-red-600">
              ⚠️ {activeHurdles.length} Active Hurdle{activeHurdles.length === 1 ? '' : 's'}!
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {CITY_ZONES.map((zone) => {
            const val = zones[zone.id] ?? 50
            const hasHurdle = hurdleSet.has(zone.id)
            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => onEnterZone(zone)}
                className={`cursor-pointer rounded-xl border-2 px-2 py-2 text-left transition-transform hover:-translate-y-0.5 ${
                  hasHurdle
                    ? 'border-red-600 bg-red-50 shadow-[2px_2px_0_#DC2626]'
                    : 'border-ink bg-white shadow-[2px_2px_0_#1F2A24] hover:bg-saffron/25'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-black text-ink">
                  <span>{zone.icon}</span>
                  <span className={hasHurdle ? 'text-red-600' : 'text-emerald-india'}>
                    {val}%
                  </span>
                </div>
                <div className="mt-0.5 truncate text-[11px] font-extrabold text-ink">
                  {zone.name}
                </div>
                <div className="truncate text-[9px] font-bold text-ink/60">
                  {hasHurdle ? 'HURDLE! +75 Bounty XP →' : `Play ${zone.gameLabel} →`}
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default CityHub3D
