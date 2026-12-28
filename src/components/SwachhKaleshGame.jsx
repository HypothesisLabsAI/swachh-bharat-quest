import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import {
  KALESH_PICKUP_LEGEND,
  KALESH_SHOP_LABELS,
  LANE_POSITIONS,
  LANE_WIDTH,
  RACE_LENGTH_METERS,
  ROAD_WIDTH,
  disposeThreeTree,
  getCityTheme,
} from '../game/swachhKaleshConfig'
import {
  playChallanStamp,
  playClick,
  playCountdownTick,
  playCowMoo,
  playDriftWhoosh,
  playFail,
  playGaadiChime,
  playHorn,
  playSuccess,
  playTurboWhistle,
} from '../services/soundEngine'

// Create a crisp canvas texture for desi shop signs & the highway gantry.
function makeSignTexture(text, bg = '#046A38', fg = '#FFF8EC', width = 256, height = 64) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, width, height)
  ctx.strokeStyle = '#1F2A24'
  ctx.lineWidth = 6
  ctx.strokeRect(3, 3, width - 6, height - 6)
  ctx.fillStyle = fg
  ctx.font = `900 ${Math.round(height * 0.44)}px system-ui, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, width / 2, height / 2 + 2)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

// Build our chunky stylized 3D Kachra Gaadi (player truck).
function buildPlayerTruck(theme) {
  const group = new THREE.Group()

  const bodyMat = new THREE.MeshStandardMaterial({ color: theme.truckBody, roughness: 0.45 })
  const trimMat = new THREE.MeshStandardMaterial({ color: theme.truckTrim, roughness: 0.4 })
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.8 })
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    roughness: 0.15,
    metalness: 0.2,
  })
  const lightMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 1.5,
  })

  // Chassis
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.55, 5.1), darkMat)
  chassis.position.set(0, 0.65, 0)
  group.add(chassis)

  // Cab
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.55, 1.9), bodyMat)
  cab.position.set(0, 1.65, -1.3)
  group.add(cab)

  // Saffron roof visor
  const visor = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.22, 2.05), trimMat)
  visor.position.set(0, 2.5, -1.32)
  group.add(visor)

  // Windshield
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.72, 0.12), glassMat)
  windshield.position.set(0, 1.86, -2.25)
  group.add(windshield)

  // Back twin-bin hopper (wet green + dry blue!)
  const wetBin = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 1.35, 2.7),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.5 }),
  )
  wetBin.position.set(-0.6, 1.55, 1.0)
  group.add(wetBin)

  const dryBin = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 1.35, 2.7),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 }),
  )
  dryBin.position.set(0.6, 1.55, 1.0)
  group.add(dryBin)

  // Blinking roof beacon
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff9933,
    emissive: 0xff9933,
    emissiveIntensity: 2.0,
  })
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.28, 12), beaconMat)
  beacon.position.set(0, 2.74, -1.3)
  group.add(beacon)

  // Headlights & taillights
  const hlLeft = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.24, 0.1), lightMat)
  hlLeft.position.set(-0.82, 1.15, -2.28)
  const hlRight = hlLeft.clone()
  hlRight.position.x = 0.82
  group.add(hlLeft, hlRight)

  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.4,
  })
  const tlLeft = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.1), tailMat)
  tlLeft.position.set(-0.82, 1.05, 2.38)
  const tlRight = tlLeft.clone()
  tlRight.position.x = 0.82
  group.add(tlLeft, tlRight)

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.42, 14)
  wheelGeo.rotateZ(Math.PI / 2)
  const wheelOffsets = [
    [-1.32, 0.5, -1.5],
    [1.32, 0.5, -1.5],
    [-1.32, 0.5, 1.45],
    [1.32, 0.5, 1.45],
  ]
  const wheels = wheelOffsets.map(([x, y, z]) => {
    const w = new THREE.Mesh(wheelGeo, darkMat)
    w.position.set(x, y, z)
    group.add(w)
    return w
  })

  return { group, wheels, beacon }
}

// Build iconic Indian green-and-yellow Auto-Rickshaw obstacle.
function buildAutoRickshaw() {
  const g = new THREE.Group()
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.45 })
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 })

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.9, 2.8), greenMat)
  base.position.set(0, 0.8, 0)
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.85, 2.15), yellowMat)
  top.position.set(0, 1.65, 0.15)
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.18, 2.3), darkMat)
  roof.position.set(0, 2.12, 0.15)
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.25, 10)
  wheelGeo.rotateZ(Math.PI / 2)
  const w1 = new THREE.Mesh(wheelGeo, darkMat)
  w1.position.set(0, 0.32, -1.1)
  const w2 = new THREE.Mesh(wheelGeo, darkMat)
  w2.position.set(-0.85, 0.32, 0.85)
  const w3 = w2.clone()
  w3.position.x = 0.85
  g.add(base, top, roof, w1, w2, w3)
  return g
}

// Build a cheeky blocky low-poly VIP Road Cow.
function buildCow() {
  const g = new THREE.Group()
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfafaf9, roughness: 0.8 })
  const spotMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 })
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.15, 1.2), whiteMat)
  body.position.set(0, 1.15, 0)
  const spot = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.6, 1.24), spotMat)
  spot.position.set(-0.3, 1.3, 0)
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.8, 0.85), whiteMat)
  head.position.set(1.55, 1.55, 0)
  const horns = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.45, 0.95), spotMat)
  horns.position.set(1.55, 2.05, 0)
  const legGeo = new THREE.BoxGeometry(0.28, 0.75, 0.28)
  const legs = [
    [-0.95, 0.37, -0.38],
    [-0.95, 0.37, 0.38],
    [0.95, 0.37, -0.38],
    [0.95, 0.37, 0.38],
  ].map(([x, y, z]) => {
    const leg = new THREE.Mesh(legGeo, whiteMat)
    leg.position.set(x, y, z)
    return leg
  })
  g.add(body, spot, head, horns, ...legs)
  return g
}

// Build the rival red Litter-Buggy racing bot.
function buildRivalBuggy() {
  const g = new THREE.Group()
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 })
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 })
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.95, 4.0), redMat)
  base.position.set(0, 0.9, 0)
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.0, 1.8), darkMat)
  cabin.position.set(0, 1.8, -0.5)
  const siren = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.28, 0.4),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xef4444,
      emissiveIntensity: 1.8,
    }),
  )
  siren.position.set(0, 2.45, -0.5)
  g.add(base, cabin, siren)
  return g
}

// Build glowing pickup / trap item with signature Delivery-Kalesh ground ring!
function buildPickupMesh(type) {
  const g = new THREE.Group()
  let ringColor = 0x10b981
  let bodyMesh = null

  if (type === 'bag') {
    ringColor = 0x10b981
    bodyMesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.72, 0),
      new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.4 }),
    )
  } else if (type === 'chai') {
    ringColor = 0xf59e0b
    bodyMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.36, 0.95, 10),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.7,
      }),
    )
  } else if (type === 'chappal') {
    ringColor = 0x0284c7
    bodyMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.26, 1.35),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.65,
      }),
    )
  } else if (type === 'nimbu') {
    ringColor = 0xdc2626
    bodyMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.68, 0),
      new THREE.MeshStandardMaterial({
        color: 0xa3e635,
        emissive: 0xdc2626,
        emissiveIntensity: 0.45,
      }),
    )
  } else {
    ringColor = 0xea580c
    bodyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 10, 10),
      new THREE.MeshStandardMaterial({
        color: 0xea580c,
        emissive: 0xc2410c,
        emissiveIntensity: 0.6,
      }),
    )
  }

  bodyMesh.position.y = 1.15
  const ringGeo = new THREE.RingGeometry(1.1, 1.5, 22)
  ringGeo.rotateX(-Math.PI / 2)
  const ring = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({
      color: ringColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    }),
  )
  ring.position.y = 0.08
  g.add(bodyMesh, ring)
  return { group: g, body: bodyMesh }
}

function SwachhKaleshGame({ city, onComplete, onReturnHub, lastRoundInfo }) {
  const containerRef = useRef(null)
  const mountRef = useRef(null)
  const minimapRef = useRef(null)
  const inputRef = useRef({
    left: false,
    right: false,
    up: false,
    down: false,
    drift: false,
    fireQueued: false,
    hornQueued: false,
  })
  const controlRef = useRef({ phase: 'intro', nightMode: false })

  const [phase, setPhase] = useState('intro') // 'intro' | 'countdown' | 'racing' | 'finished'
  const [countdownText, setCountdownText] = useState('3')
  const [nightMode, setNightMode] = useState(true) // Night mode looks awesome!
  const [webglError, setWebglError] = useState('')
  const [eventToast, setEventToast] = useState(null)
  const [hud, setHud] = useState({
    distanceLeft: RACE_LENGTH_METERS,
    speedKmh: 0,
    score: 0,
    combo: 1,
    bags: 0,
    ammo: 3,
    challans: 0,
    rivalGap: 18,
    chaiTime: 0,
    invertTime: 0,
    splatTime: 0,
    elapsed: 0,
  })
  const [result, setResult] = useState(null)
  const toastTimerRef = useRef(null)
  const finishCbRef = useRef(onComplete)
  finishCbRef.current = onComplete

  const theme = getCityTheme(city?.id)

  function showToast(text, tone = 'good') {
    setEventToast({ text, tone, id: Date.now() + Math.random() })
    clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => setEventToast(null), 1500)
  }

  // Keep refs in sync with React state without rebuilding the 3D scene.
  useEffect(() => {
    controlRef.current.phase = phase
  }, [phase])

  useEffect(() => {
    controlRef.current.nightMode = nightMode
  }, [nightMode])

  function clearInputs() {
    inputRef.current.left = false
    inputRef.current.right = false
    inputRef.current.up = false
    inputRef.current.down = false
    inputRef.current.drift = false
    inputRef.current.fireQueued = false
    inputRef.current.hornQueued = false
  }

  function startRace() {
    playGaadiChime()
    clearInputs()
    setResult(null)
    setEventToast(null)
    setCountdownText('3')
    setHud({
      distanceLeft: RACE_LENGTH_METERS,
      speedKmh: 0,
      score: 0,
      combo: 1,
      bags: 0,
      ammo: 3,
      challans: 0,
      rivalGap: 22,
      chaiTime: 0,
      invertTime: 0,
      splatTime: 0,
      elapsed: 0,
    })
    controlRef.current.phase = 'countdown'
    controlRef.current.restartRequested = true
    setPhase('countdown')
  }

  function togglePause() {
    const cur = controlRef.current.phase
    if (cur === 'racing') {
      playClick()
      clearInputs()
      controlRef.current.phase = 'paused'
      setPhase('paused')
    } else if (cur === 'paused') {
      playClick()
      controlRef.current.phase = 'racing'
      setPhase('racing')
    }
  }

  function triggerTouch(key, active) {
    if (key === 'drift' && active && !inputRef.current.drift) {
      playDriftWhoosh()
    }
    inputRef.current[key] = active
  }

  function triggerAction(actionKey) {
    inputRef.current[actionKey] = true
  }

  function toggleFullscreen() {
    const el = containerRef.current
    if (!el) return
    playClick()
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {})
    } else {
      document.exitFullscreen?.().catch(() => {})
    }
  }

  // Build & run the Three.js 3D scene!
  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return undefined

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    } catch {
      setWebglError('WebGL is unavailable on this browser. Try another browser or enable hardware acceleration.')
      return undefined
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(mount.clientWidth || 640, mount.clientHeight || 420)
    mount.innerHTML = ''
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const fog = new THREE.FogExp2(0x111834, 0.0068)
    scene.fog = fog

    const camera = new THREE.PerspectiveCamera(
      62,
      (mount.clientWidth || 640) / (mount.clientHeight || 420),
      0.5,
      360,
    )
    camera.position.set(0, 6.8, 12.5)

    // Lighting (dynamically updated between Night / Day!)
    const hemiLight = new THREE.HemisphereLight(0xfef3c7, 0x1e293b, 0.75)
    scene.add(hemiLight)
    const dirLight = new THREE.DirectionalLight(0xfff8dc, 0.85)
    dirLight.position.set(30, 55, 25)
    scene.add(dirLight)

    // Road + ground plane
    const totalLength = RACE_LENGTH_METERS + 260
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.95 })
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, totalLength), groundMat)
    ground.rotation.x = -Math.PI / 2
    ground.position.set(0, -0.05, -totalLength / 2 + 60)
    scene.add(ground)

    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(ROAD_WIDTH, totalLength),
      new THREE.MeshStandardMaterial({ color: 0x262933, roughness: 0.9 }),
    )
    road.rotation.x = -Math.PI / 2
    road.position.set(0, 0, -totalLength / 2 + 60)
    scene.add(road)

    // Curbs & dashed lane dividers
    const dashGeo = new THREE.PlaneGeometry(0.32, 4.6)
    dashGeo.rotateX(-Math.PI / 2)
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xfff8ec, transparent: true, opacity: 0.85 })
    const curbGeo = new THREE.BoxGeometry(0.8, 0.35, 6)
    const curbA = new THREE.MeshStandardMaterial({ color: 0xff9933 })
    const curbB = new THREE.MeshStandardMaterial({ color: 0x111827 })

    for (let z = 30; z > -RACE_LENGTH_METERS - 120; z -= 10) {
      const d1 = new THREE.Mesh(dashGeo, dashMat)
      d1.position.set(-LANE_WIDTH / 2, 0.03, z)
      const d2 = d1.clone()
      d2.position.x = LANE_WIDTH / 2
      scene.add(d1, d2)

      const useA = Math.abs(Math.round(z / 10)) % 2 === 0
      const cL = new THREE.Mesh(curbGeo, useA ? curbA : curbB)
      cL.position.set(-ROAD_WIDTH / 2 - 0.4, 0.17, z)
      const cR = cL.clone()
      cR.position.x = ROAD_WIDTH / 2 + 0.4
      scene.add(cL, cR)
    }

    // Elevated Metro Viaduct + moving Metro Train!
    const viaduct = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 1.3, totalLength),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7 }),
    )
    viaduct.position.set(17.5, 13.5, -totalLength / 2 + 60)
    scene.add(viaduct)

    const pillarGeo = new THREE.BoxGeometry(1.7, 13.5, 1.7)
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x475569 })
    for (let z = 0; z > -RACE_LENGTH_METERS - 80; z -= 42) {
      const pillar = new THREE.Mesh(pillarGeo, pillarMat)
      pillar.position.set(17.5, 6.75, z)
      scene.add(pillar)
    }

    const metroTrain = new THREE.Group()
    const trainBody = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 3.0, 26),
      new THREE.MeshStandardMaterial({
        color: theme.metroColor,
        emissive: theme.metroColor,
        emissiveIntensity: 0.35,
      }),
    )
    trainBody.position.y = 15.8
    const trainStrip = new THREE.Mesh(
      new THREE.BoxGeometry(3.52, 0.65, 24),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfef08a,
        emissiveIntensity: 1.3,
      }),
    )
    trainStrip.position.y = 16.3
    metroTrain.add(trainBody, trainStrip)
    metroTrain.position.x = 17.5
    scene.add(metroTrain)

    // Roadside Buildings, Glowing Desi Shops, Trees & Streetlamps
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f })
    const leafMat = new THREE.MeshStandardMaterial({ color: theme.treeColor, roughness: 0.7 })
    const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x334155 })
    const lampBulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 1.8,
    })

    for (let z = 10, idx = 0; z > -RACE_LENGTH_METERS - 60; z -= 24, idx++) {
      for (const side of [-1, 1]) {
        const bHeight = 9 + ((idx * 7 + (side > 0 ? 3 : 1)) % 18)
        const bColor = theme.buildingColors[(idx + (side > 0 ? 2 : 0)) % theme.buildingColors.length]
        const building = new THREE.Mesh(
          new THREE.BoxGeometry(9, bHeight, 12),
          new THREE.MeshStandardMaterial({ color: bColor, roughness: 0.7 }),
        )
        building.position.set(side * (ROAD_WIDTH / 2 + 12 + (idx % 2) * 3), bHeight / 2, z)
        scene.add(building)

        // Glowing desi shop signboard on ground floor
        if (idx % 2 === 0) {
          const shopText = KALESH_SHOP_LABELS[(idx + (side > 0 ? 3 : 0)) % KALESH_SHOP_LABELS.length]
          const sign = new THREE.Mesh(
            new THREE.PlaneGeometry(7.2, 1.8),
            new THREE.MeshBasicMaterial({
              map: makeSignTexture(shopText, side > 0 ? '#046A38' : '#E07A16', '#FFF8EC'),
            }),
          )
          sign.position.set(side * (ROAD_WIDTH / 2 + 7.2 + (idx % 2) * 3), 3.2, z)
          sign.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2
          scene.add(sign)
        }

        // Stylized street tree (pink blossoms in Bengaluru!)
        const treeX = side * (ROAD_WIDTH / 2 + 3.2)
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 3.2, 6), trunkMat)
        trunk.position.set(treeX, 1.6, z - 8)
        const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 0), leafMat)
        crown.position.set(treeX, 4.3, z - 8)
        scene.add(trunk, crown)

        // Streetlamp
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 7.2, 6), lampPoleMat)
        pole.position.set(side * (ROAD_WIDTH / 2 + 1.4), 3.6, z + 5)
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), lampBulbMat)
        bulb.position.set(side * (ROAD_WIDTH / 2 + 0.5), 7.2, z + 5)
        scene.add(pole, bulb)
      }
    }

    // Overhead City Highway Sign Gantry at 120m
    const gantryMat = new THREE.MeshStandardMaterial({ color: 0x334155 })
    const gL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 9, 0.6), gantryMat)
    gL.position.set(-ROAD_WIDTH / 2 - 1, 4.5, -120)
    const gR = gL.clone()
    gR.position.x = ROAD_WIDTH / 2 + 1
    const gBoard = new THREE.Mesh(
      new THREE.BoxGeometry(ROAD_WIDTH + 2, 2.8, 0.4),
      new THREE.MeshBasicMaterial({
        map: makeSignTexture(
          `${city.name.toUpperCase()} · ${theme.roadLabel}`,
          '#046A38',
          '#FFF8EC',
          512,
          96,
        ),
      }),
    )
    gBoard.position.set(0, 8.2, -120)
    scene.add(gL, gR, gBoard)

    // Finish Arch (Swachhata Gate at RACE_LENGTH_METERS)
    const finL = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 10, 1.1),
      new THREE.MeshStandardMaterial({ color: 0xff9933 }),
    )
    finL.position.set(-ROAD_WIDTH / 2 - 0.5, 5, -RACE_LENGTH_METERS)
    const finR = finL.clone()
    finR.position.x = ROAD_WIDTH / 2 + 0.5
    const finBoard = new THREE.Mesh(
      new THREE.BoxGeometry(ROAD_WIDTH + 2.2, 3.0, 0.5),
      new THREE.MeshBasicMaterial({
        map: makeSignTexture('SWACHH FINISH LINE 🏁', '#FACC15', '#1F2A24', 512, 96),
      }),
    )
    finBoard.position.set(0, 9.2, -RACE_LENGTH_METERS)
    scene.add(finL, finR, finBoard)

    // Player Truck + Rival Buggy
    const playerRig = buildPlayerTruck(theme)
    scene.add(playerRig.group)

    const rival = buildRivalBuggy()
    scene.add(rival)

    // Spawn dynamic objects containers
    const pickups = []
    const obstacles = []
    const projectiles = []

    function clearEntities() {
      pickups.forEach((p) => {
        scene.remove(p.mesh.group)
        disposeThreeTree(p.mesh.group)
      })
      obstacles.forEach((o) => {
        scene.remove(o.mesh)
        disposeThreeTree(o.mesh)
      })
      projectiles.forEach((pr) => scene.remove(pr.mesh))
      pickups.length = 0
      obstacles.length = 0
      projectiles.length = 0
    }

    // Shared projectile geometry & material (reused every shot — zero GPU leak!)
    const sharedProjGeo = new THREE.BoxGeometry(0.75, 0.28, 1.55)
    const sharedProjMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.3,
    })

    function populateCourse() {
      clearEntities()
      const occupiedSlots = []

      // Traffic Auto-Rickshaws & VIP Road Cows first so pickups can stagger safely around them!
      for (let z = -98; z > -RACE_LENGTH_METERS + 70; z -= 68) {
        const lane = LANE_POSITIONS[Math.floor(Math.random() * 3)]
        const isCow = Math.random() > 0.58
        const mesh = isCow ? buildCow() : buildAutoRickshaw()
        mesh.position.set(lane, 0, z)
        scene.add(mesh)
        occupiedSlots.push({ lane, z })
        obstacles.push({
          kind: isCow ? 'cow' : 'auto',
          mesh,
          x: lane,
          z,
          baseSpeed: isCow ? 0 : 12 + Math.random() * 8,
          clearedByHorn: false,
          hit: false,
        })
      }

      // Guaranteed rich line of pickups & traps staggered away from stationary cows/autos!
      for (let z = -56; z > -RACE_LENGTH_METERS + 45; z -= 34) {
        const blockedLanes = new Set(
          occupiedSlots
            .filter((slot) => Math.abs(slot.z - z) < 16)
            .map((slot) => slot.lane),
        )
        const freeLanes = LANE_POSITIONS.filter((l) => !blockedLanes.has(l))
        const lanePool = freeLanes.length > 0 ? freeLanes : LANE_POSITIONS
        const lane = lanePool[Math.floor(Math.random() * lanePool.length)]

        const r = Math.random()
        let type = 'bag'
        if (r > 0.84) type = 'nimbu'
        else if (r > 0.72) type = 'pichkari'
        else if (r > 0.56) type = 'chai'
        else if (r > 0.42) type = 'chappal'

        const mesh = buildPickupMesh(type)
        mesh.group.position.set(lane, 0, z)
        scene.add(mesh.group)
        pickups.push({ type, mesh, z, x: lane, active: true })
      }
    }

    // Core mutable simulation state
    const sim = {
      px: 0,
      pz: 0,
      speed: 0,
      rivalX: 3,
      rivalZ: -20,
      rivalStun: 0,
      score: 0,
      combo: 1,
      bags: 0,
      ammo: 3,
      challans: 0,
      chaiTime: 0,
      invertTime: 0,
      splatTime: 0,
      shake: 0,
      countdown: 3,
      lastBeat: 4,
      elapsed: 0,
      hudTick: 0,
    }

    function resetSimulation() {
      clearInputs()
      sim.px = 0
      sim.pz = 0
      sim.speed = 0
      sim.rivalX = 3
      sim.rivalZ = -22
      sim.rivalStun = 0
      sim.score = 0
      sim.combo = 1
      sim.bags = 0
      sim.ammo = 3
      sim.challans = 0
      sim.chaiTime = 0
      sim.invertTime = 0
      sim.splatTime = 0
      sim.shake = 0
      sim.countdown = 3.0
      sim.lastBeat = 4
      sim.elapsed = 0
      playerRig.group.position.set(0, 0, 0)
      playerRig.group.rotation.set(0, 0, 0)
      rival.position.set(sim.rivalX, 0, sim.rivalZ)
      populateCourse()
    }

    resetSimulation()

    // Keyboard controls (ignore events while typing in forms/dialogs or holding modifier keys!)
    function onKeyDown(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.target?.closest?.('input, textarea, select, [contenteditable="true"], [role="dialog"]')) {
        return
      }
      const k = e.key.toLowerCase()
      if ((k === 'p' || e.key === 'Escape') && !e.repeat) {
        if (controlRef.current.phase === 'racing' || controlRef.current.phase === 'paused') {
          e.preventDefault()
          togglePause()
          return
        }
      }
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
        if (controlRef.current.phase === 'racing' || controlRef.current.phase === 'countdown') {
          e.preventDefault()
        }
      }
      if (k === 'a' || k === 'arrowleft') inputRef.current.left = true
      if (k === 'd' || k === 'arrowright') inputRef.current.right = true
      if (k === 'w' || k === 'arrowup') inputRef.current.up = true
      if (k === 's' || k === 'arrowdown') inputRef.current.down = true
      if (k === 'shift') {
        if (!e.repeat && !inputRef.current.drift && controlRef.current.phase === 'racing') {
          playDriftWhoosh()
        }
        inputRef.current.drift = true
      }
      if (e.repeat) return
      if (k === ' ') inputRef.current.fireQueued = true
      if (k === 'h') inputRef.current.hornQueued = true
      if (k === 'r' && (controlRef.current.phase === 'racing' || controlRef.current.phase === 'paused' || controlRef.current.phase === 'finished')) {
        startRace()
      }
    }

    function onKeyUp(e) {
      const k = e.key.toLowerCase()
      if (k === 'a' || k === 'arrowleft') inputRef.current.left = false
      if (k === 'd' || k === 'arrowright') inputRef.current.right = false
      if (k === 'w' || k === 'arrowup') inputRef.current.up = false
      if (k === 's' || k === 'arrowdown') inputRef.current.down = false
      if (k === 'shift') inputRef.current.drift = false
    }

    function onBlur() {
      inputRef.current.left = false
      inputRef.current.right = false
      inputRef.current.up = false
      inputRef.current.down = false
      inputRef.current.drift = false
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)

    // Keep renderer matched to container size
    const resizeObserver = new ResizeObserver(() => {
      if (!mount) return
      const w = mount.clientWidth || 640
      const h = mount.clientHeight || 420
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    })
    resizeObserver.observe(mount)

    // Helper: draw bottom-right GPS minimap!
    function drawMinimap() {
      const cv = minimapRef.current
      if (!cv) return
      const ctx = cv.getContext('2d')
      const size = cv.width
      const cx = size / 2
      const cy = size / 2

      ctx.clearRect(0, 0, size, size)
      ctx.save()
      ctx.beginPath()
      ctx.arc(cx, cy, cx - 3, 0, Math.PI * 2)
      ctx.clip()

      // Background
      ctx.fillStyle = '#0f172a'
      ctx.fillRect(0, 0, size, size)

      // Road strip
      ctx.fillStyle = '#334155'
      ctx.fillRect(cx - 18, 0, 36, size)
      ctx.strokeStyle = '#fbbf24'
      ctx.setLineDash([4, 4])
      ctx.beginPath()
      ctx.moveTo(cx, 0)
      ctx.lineTo(cx, size)
      ctx.stroke()
      ctx.setLineDash([])

      // Map world coords around player (looking 180m ahead)
      const scaleZ = 0.42
      const scaleX = 1.75

      // Nearby pickups
      for (const p of pickups) {
        if (!p.active) continue
        const dz = p.z - sim.pz
        if (dz > 25 || dz < -180) continue
        ctx.fillStyle =
          p.type === 'nimbu' || p.type === 'pichkari'
            ? '#ef4444'
            : p.type === 'chai'
              ? '#fbbf24'
              : '#10b981'
        ctx.beginPath()
        ctx.arc(cx + p.x * scaleX, cy + 28 + dz * scaleZ, 2.7, 0, Math.PI * 2)
        ctx.fill()
      }

      // Nearby traffic Auto-Rickshaws & VIP Road Cows
      for (const obs of obstacles) {
        if (obs.hit || obs.clearedByHorn) continue
        const odz = obs.z - sim.pz
        if (odz > 25 || odz < -180) continue
        ctx.fillStyle = obs.kind === 'cow' ? '#f8fafc' : '#facc15'
        ctx.fillRect(cx + obs.x * scaleX - 2.8, cy + 28 + odz * scaleZ - 2.8, 5.6, 5.6)
      }

      // Rival dot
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

      // Finish line strip if close
      const fdz = -RACE_LENGTH_METERS - sim.pz
      if (fdz > -200) {
        ctx.fillStyle = '#facc15'
        ctx.fillRect(cx - 18, cy + 28 + fdz * scaleZ, 36, 4)
      }

      // Player arrow
      ctx.fillStyle = '#22c55e'
      ctx.beginPath()
      ctx.moveTo(cx + sim.px * scaleX, cy + 20)
      ctx.lineTo(cx + sim.px * scaleX - 5.5, cy + 33)
      ctx.lineTo(cx + sim.px * scaleX + 5.5, cy + 33)
      ctx.closePath()
      ctx.fill()

      ctx.restore()
      // Crisp comic border ring
      ctx.strokeStyle = '#facc15'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(cx, cy, cx - 2, 0, Math.PI * 2)
      ctx.stroke()
    }

    // Hoisted reusable vectors & colors so animate() makes zero per-frame allocations
    const nightBgColor = new THREE.Color(0x0f1730)
    const dayBgColor = new THREE.Color(0xbae6fd)
    const camTargetVec = new THREE.Vector3()
    const lookTargetVec = new THREE.Vector3()
    let countdownClearTimer = null
    let lastMoodNight = null

    // Main 60fps animation loop
    let rafId = 0
    let prevTime = performance.now()

    function animate(now) {
      rafId = requestAnimationFrame(animate)
      const dt = Math.min(0.05, (now - prevTime) / 1000)
      prevTime = now

      if (controlRef.current.restartRequested) {
        controlRef.current.restartRequested = false
        clearTimeout(countdownClearTimer)
        resetSimulation()
      }

      // Live Day / Night mood transition (only mutates colors when toggled!)
      const isNight = controlRef.current.nightMode
      if (isNight !== lastMoodNight) {
        lastMoodNight = isNight
        scene.background = isNight ? nightBgColor : dayBgColor
        fog.color.setHex(isNight ? 0x0f1730 : 0xe0f2fe)
        fog.density = isNight ? 0.0068 : 0.004
        hemiLight.intensity = isNight ? 0.65 : 1.05
        dirLight.intensity = isNight ? 0.6 : 1.0
        groundMat.color.setHex(isNight ? 0x1e293b : 0x4d7c0f)
        lampBulbMat.emissiveIntensity = isNight ? 2.2 : 0.15
      }

      // Ambient metro train cruising overhead
      metroTrain.position.z = ((now * 0.03) % (RACE_LENGTH_METERS + 120)) - RACE_LENGTH_METERS - 20

      // Gentle pickup spin & bob
      for (const p of pickups) {
        if (!p.active) continue
        p.mesh.body.rotation.y += dt * 2.4
        p.mesh.body.position.y = 1.1 + Math.sin(now * 0.005 + p.z) * 0.2
      }

      // Beacon pulse
      playerRig.beacon.material.emissiveIntensity = 1.2 + Math.sin(now * 0.014) * 1.1

      const curPhase = controlRef.current.phase

      if (curPhase === 'intro') {
        // Cinematic orbiting showcase camera over the glowing Indian street!
        const orbitX = Math.sin(now * 0.0005) * 4.5
        camera.position.set(orbitX, 7.2, 13.5)
        camera.lookAt(0, 2.2, -16)
      } else if (curPhase === 'countdown') {
        sim.countdown -= dt
        const beat = Math.ceil(sim.countdown)
        if (beat !== sim.lastBeat && beat >= 1) {
          sim.lastBeat = beat
          setCountdownText(String(beat))
          playCountdownTick(beat)
        }
        if (sim.countdown <= 0) {
          setCountdownText('GO!')
          playCountdownTick(0)
          playHorn()
          controlRef.current.phase = 'racing'
          setPhase('racing')
          clearTimeout(countdownClearTimer)
          countdownClearTimer = setTimeout(() => setCountdownText(''), 650)
        }
        camTargetVec.set(sim.px * 0.45, 6.2, sim.pz + 11.2)
        lookTargetVec.set(sim.px * 0.4, 1.8, sim.pz - 14)
        camera.position.lerp(camTargetVec, 0.1)
        camera.lookAt(lookTargetVec)
      } else if (curPhase === 'racing') {
        sim.elapsed += dt
        if (sim.chaiTime > 0) sim.chaiTime = Math.max(0, sim.chaiTime - dt)
        if (sim.invertTime > 0) sim.invertTime = Math.max(0, sim.invertTime - dt)
        if (sim.splatTime > 0) sim.splatTime = Math.max(0, sim.splatTime - dt)
        if (sim.shake > 0) sim.shake = Math.max(0, sim.shake - dt * 2.5)
        if (sim.rivalStun > 0) sim.rivalStun = Math.max(0, sim.rivalStun - dt)

        // Speed & acceleration: coasting caps at 26 m/s so AFK loses; pressing W/↑ hits 44 m/s (64 w/ Chai)!
        const cruiseCap = inputRef.current.up ? 44 : 26
        const maxSpeed = sim.chaiTime > 0 ? 64 : cruiseCap
        const accel = inputRef.current.up ? 50 : inputRef.current.down ? -55 : 18
        if (sim.speed > maxSpeed && !inputRef.current.down) {
          sim.speed = Math.max(maxSpeed, sim.speed - 16 * dt)
        } else {
          sim.speed = THREE.MathUtils.clamp(sim.speed + accel * dt, 10, maxSpeed)
        }

        // Steering (inverted during Nimbu Mirchi trap!)
        const steerSign = sim.invertTime > 0 ? -1 : 1
        const driftBoost = inputRef.current.drift ? 1.55 : 1.0
        let steerInput = 0
        if (inputRef.current.left) steerInput -= 1
        if (inputRef.current.right) steerInput += 1
        sim.px = THREE.MathUtils.clamp(
          sim.px + steerInput * steerSign * 15.5 * driftBoost * dt,
          -ROAD_WIDTH / 2 + 1.5,
          ROAD_WIDTH / 2 - 1.5,
        )

        // Forward movement (negative Z is forward down the avenue)
        sim.pz -= sim.speed * dt
        playerRig.group.position.set(sim.px, 0, sim.pz)
        playerRig.group.rotation.z = THREE.MathUtils.lerp(
          playerRig.group.rotation.z,
          -steerInput * steerSign * (inputRef.current.drift ? 0.16 : 0.08),
          0.16,
        )
        playerRig.group.rotation.y = THREE.MathUtils.lerp(
          playerRig.group.rotation.y,
          -steerInput * steerSign * (inputRef.current.drift ? 0.22 : 0.08),
          0.16,
        )
        playerRig.wheels.forEach((w) => {
          w.rotation.x -= sim.speed * dt * 0.65
        })

        // Rival bot pacing & weaving (~38.5 m/s average — beats coasting AFK, fair to active drivers!)
        const rivalBase = sim.rivalStun > 0 ? 11 : 38.5 + Math.sin(sim.elapsed * 0.65) * 3.5
        sim.rivalZ -= rivalBase * dt
        sim.rivalX = Math.sin(sim.elapsed * 0.85) * 5.2
        rival.position.set(sim.rivalX, 0, sim.rivalZ)
        rival.rotation.y = sim.rivalStun > 0 ? now * 0.015 : 0

        // Horn action (H) — scares VIP Road Cows right out of your lane!
        if (inputRef.current.hornQueued) {
          inputRef.current.hornQueued = false
          playHorn()
          let cleared = false
          for (const obs of obstacles) {
            if (obs.kind === 'cow' && !obs.clearedByHorn) {
              const distZ = sim.pz - obs.z
              if (distZ > 0 && distZ < 55) {
                obs.clearedByHorn = true
                sim.score += 40
                cleared = true
                playCowMoo()
                showToast('MOO! VIP Cow cleared! +40 🐄', 'horn')
              }
            }
          }
          if (!cleared) {
            showToast('HORN OK PLEASE! 📯', 'horn')
          }
        }

        // Fire E-Challan / Hawai Chappal projectile (Space)!
        if (inputRef.current.fireQueued) {
          inputRef.current.fireQueued = false
          if (sim.ammo > 0) {
            sim.ammo -= 1
            playChallanStamp()
            const projMesh = new THREE.Mesh(sharedProjGeo, sharedProjMat)
            projMesh.position.set(sim.px, 1.4, sim.pz - 2.6)
            scene.add(projMesh)
            projectiles.push({ mesh: projMesh, x: sim.px, z: sim.pz - 2.6, life: 2.0 })
          } else {
            playFail()
            showToast('No E-Challan ammo! Grab 🩴 rings!', 'bad')
          }
        }

        // Update projectiles with swept segment collision (prevents fast-shot tunneling!)
        for (let i = projectiles.length - 1; i >= 0; i--) {
          const pr = projectiles[i]
          const prevZ = pr.z
          pr.z -= 95 * dt
          pr.life -= dt
          pr.mesh.position.set(pr.x, 1.4, pr.z)
          pr.mesh.rotation.y += dt * 16

          const minSegZ = Math.min(prevZ, pr.z)
          const maxSegZ = Math.max(prevZ, pr.z)
          const overlapsSegment = (targetZ, pad) =>
            targetZ >= minSegZ - pad && targetZ <= maxSegZ + pad

          let hitSomething = false
          if (Math.abs(pr.x - sim.rivalX) < 3.0 && overlapsSegment(sim.rivalZ, 3.0)) {
            sim.rivalStun = 2.4
            sim.challans += 1
            sim.score += 150
            playSuccess(sim.combo + 2)
            showToast('₹500 E-CHALLAN HIT! Rival Spinning! +150', 'good')
            hitSomething = true
          } else {
            for (const obs of obstacles) {
              if (!obs.hit && !obs.clearedByHorn && obs.kind === 'auto') {
                if (Math.abs(pr.x - obs.x) < 2.6 && overlapsSegment(obs.z, 2.4)) {
                  obs.hit = true
                  obs.mesh.visible = false
                  sim.challans += 1
                  sim.score += 60
                  playSuccess(sim.combo)
                  showToast('Auto Cleared! ₹200 Challan! +60', 'good')
                  hitSomething = true
                  break
                }
              }
            }
          }

          if (hitSomething || pr.life <= 0) {
            scene.remove(pr.mesh)
            projectiles.splice(i, 1)
          }
        }

        // Pickup / Trap collisions
        for (const p of pickups) {
          if (!p.active) continue
          if (Math.abs(sim.px - p.x) < 2.25 && Math.abs(sim.pz - p.z) < 3.2) {
            p.active = false
            p.mesh.group.visible = false
            if (p.type === 'bag') {
              sim.bags += 1
              sim.combo = Math.min(8, sim.combo + 1)
              sim.score += 20 * sim.combo
              playSuccess(sim.combo)
              showToast(`+${20 * sim.combo} Kachra Bag! (x${sim.combo})`, 'good')
            } else if (p.type === 'chai') {
              sim.chaiTime = 4.0
              sim.score += 50
              playTurboWhistle()
              showToast('☕ GARAM CHAI TURBO! +55% SPEED!', 'horn')
            } else if (p.type === 'chappal') {
              sim.ammo += 2
              sim.score += 25
              playClick()
              showToast('🩴 +2 E-Challan Throws! Press SPACE!', 'good')
            } else if (p.type === 'nimbu') {
              sim.invertTime = 3.5
              sim.combo = 1
              sim.shake = 0.55
              playFail()
              showToast('🍋 NIMBU MIRCHI! Steering Inverted!', 'bad')
            } else if (p.type === 'pichkari') {
              sim.splatTime = 3.0
              sim.combo = 1
              sim.shake = 0.45
              playFail()
              showToast('🫗 PICHKARI SPLAT on windshield!', 'bad')
            }
          }
        }

        // Move traffic autos & cows cleared by horn
        for (const obs of obstacles) {
          if (obs.kind === 'auto') {
            obs.z -= obs.baseSpeed * dt
            obs.mesh.position.z = obs.z
          } else if (obs.clearedByHorn) {
            const targetX = obs.x >= 0 ? ROAD_WIDTH / 2 + 2.5 : -ROAD_WIDTH / 2 - 2.5
            obs.x = THREE.MathUtils.lerp(obs.x, targetX, dt * 3.5)
            obs.mesh.position.x = obs.x
          }

          if (!obs.hit && !obs.clearedByHorn && Math.abs(sim.px - obs.x) < 2.25 && Math.abs(sim.pz - obs.z) < 3.4) {
            obs.hit = true
            sim.speed = Math.max(10, sim.speed * 0.45)
            sim.combo = 1
            sim.shake = 0.8
            if (obs.kind === 'cow') playCowMoo()
            else playFail()
            showToast(
              obs.kind === 'cow' ? 'MOO! Honk (H) next time! -Speed' : 'CRASH! Auto Bumper Hit! -Speed',
              'bad',
            )
          }
        }

        // Smooth dynamic chase camera with Chai FOV boost + shake (no unnecessary matrix updates!)
        const targetFov = sim.chaiTime > 0 ? 74 : 62 + (sim.speed / 64) * 5
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 0.1)
          camera.updateProjectionMatrix()
        }

        const shakeX = sim.shake > 0 ? (Math.random() - 0.5) * sim.shake * 1.4 : 0
        const shakeY = sim.shake > 0 ? (Math.random() - 0.5) * sim.shake * 1.0 : 0
        camTargetVec.set(sim.px * 0.55 + shakeX, 6.2 + shakeY, sim.pz + 11.2)
        lookTargetVec.set(sim.px * 0.45, 2.0, sim.pz - 16)
        camera.position.lerp(camTargetVec, 0.16)
        camera.lookAt(lookTargetVec)

        // Check Finish Line!
        if (Math.abs(sim.pz) >= RACE_LENGTH_METERS) {
          const wonRace = sim.pz <= sim.rivalZ
          const raceResult = {
            wonRace,
            score: sim.score,
            bagsCollected: sim.bags,
            challansLanded: sim.challans,
            timeSeconds: sim.elapsed,
          }
          clearInputs()
          controlRef.current.phase = 'finished'
          setPhase('finished')
          setResult(raceResult)
          if (!wonRace) playGaadiChime()
          finishCbRef.current?.(city.id, raceResult)
        }

        // Throttle React HUD updates (~12 fps) so 3D loop stays buttery 60 fps!
        sim.hudTick += dt
        if (sim.hudTick > 0.08) {
          sim.hudTick = 0
          setHud({
            distanceLeft: Math.max(0, Math.round(RACE_LENGTH_METERS + sim.pz)),
            speedKmh: Math.round(sim.speed * 2.1),
            score: sim.score,
            combo: sim.combo,
            bags: sim.bags,
            ammo: sim.ammo,
            challans: sim.challans,
            rivalGap: Math.round(sim.rivalZ - sim.pz),
            chaiTime: sim.chaiTime,
            invertTime: sim.invertTime,
            splatTime: sim.splatTime,
            elapsed: sim.elapsed,
          })
        }
      }

      renderer.render(scene, camera)
      drawMinimap()
    }

    rafId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(rafId)
      clearTimeout(countdownClearTimer)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      resizeObserver.disconnect()
      clearTimeout(toastTimerRef.current)
      sharedProjGeo.dispose()
      sharedProjMat.dispose()
      disposeThreeTree(scene)
      renderer.dispose()
      renderer.domElement.remove()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city.id])

  if (webglError) {
    return (
      <div className="rounded-3xl border-[3px] border-ink bg-cream p-6 text-center shadow-[5px_5px_0_#1F2A24]">
        <p className="font-black text-red-700">{webglError}</p>
      </div>
    )
  }

  return (
    <section
      ref={containerRef}
      className="overflow-hidden bg-slate-950"
    >
      {/* 3D WebGL Viewport + Canvas Overlays Wrapper (keeps minimap anchored inside canvas!) */}
      <div className="relative">
      <div ref={mountRef} className="h-[400px] w-full sm:h-[490px]" />

      {/* Chai Turbo Speed-Lines Overlay */}
      {phase === 'racing' && hud.chaiTime > 0 && (
        <div className="pointer-events-none absolute inset-0 border-[6px] border-saffron/70 bg-gradient-to-b from-saffron/15 via-transparent to-saffron/20 animate-pulse" />
      )}

      {/* Pichkari Windshield Splat Trap Overlay! */}
      {phase === 'racing' && hud.splatTime > 0 && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute top-[18%] left-[22%] h-28 w-36 rounded-full bg-orange-600/80 blur-[1px]" />
          <div className="absolute top-[40%] left-[48%] h-36 w-40 rounded-full bg-red-600/75 blur-[1px]" />
          <div className="absolute bottom-[20%] right-[18%] h-24 w-32 rounded-full bg-orange-500/80 blur-[1px]" />
          <p className="absolute top-14 left-1/2 -translate-x-1/2 rounded-full border-2 border-ink bg-orange-500 px-3 py-1 text-xs font-black text-white">
            PICHKARI SPLAT! {hud.splatTime.toFixed(1)}s
          </p>
        </div>
      )}

      {/* Top responsive HUD bar — prevents Night/Full from overlapping FINISH card on mobile */}
      <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-30 flex flex-wrap items-start justify-between gap-2 sm:inset-x-3 sm:top-3">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          <span className="rounded-lg border-2 border-ink bg-saffron px-2 py-1 text-[10px] font-black uppercase text-ink shadow-[2px_2px_0_#111] sm:px-2.5 sm:text-[11px]">
            {city.name} · {theme.roadLabel}
          </span>
          <button
            type="button"
            onClick={() => {
              playClick()
              setNightMode((n) => !n)
            }}
            className="cursor-pointer rounded-lg border-2 border-ink bg-white px-2 py-1 text-[10px] font-black text-ink shadow-[2px_2px_0_#111] hover:bg-cream sm:px-2.5 sm:text-[11px]"
          >
            {nightMode ? '🌙 Night' : '☀️ Day'}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="cursor-pointer rounded-lg border-2 border-ink bg-white px-2 py-1 text-[10px] font-black text-ink shadow-[2px_2px_0_#111] hover:bg-cream sm:px-2.5 sm:text-[11px]"
          >
            ⛶ Full
          </button>
          {(phase === 'racing' || phase === 'paused') && (
            <button
              type="button"
              onClick={togglePause}
              className="cursor-pointer rounded-lg border-2 border-ink bg-amber-300 px-2 py-1 text-[10px] font-black text-ink shadow-[2px_2px_0_#111] hover:bg-amber-200 sm:px-2.5 sm:text-[11px]"
              aria-label={phase === 'paused' ? 'Resume race' : 'Pause race'}
            >
              {phase === 'paused' ? '▶' : '⏸'}
            </button>
          )}
        </div>

        {(phase === 'racing' || phase === 'countdown') && (
          <div className="min-w-[138px] rounded-xl border-2 border-saffron bg-slate-950/85 p-2 text-[10px] font-bold text-white backdrop-blur-sm sm:min-w-[152px] sm:p-2.5 sm:text-[11px]">
            <div className="flex justify-between gap-2">
              <span className="text-saffron">FINISH</span>
              <span className="font-mono">{hud.distanceLeft} m</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-emerald-300">SPEED</span>
              <span className="font-mono">{hud.speedKmh} km/h</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-red-400">RIVAL</span>
              <span className="font-mono">
                {hud.rivalGap > 0 ? `+${hud.rivalGap}m` : `${hud.rivalGap}m`}
              </span>
            </div>
            <div className="my-1 border-t border-white/15" />
            <div className="flex justify-between gap-2">
              <span>🗑️ {hud.bags} · 🩴 {hud.ammo}</span>
              <span className="text-amber-300">x{hud.combo}</span>
            </div>
            <div className="text-right text-xs font-black text-saffron">
              {hud.score} pts
            </div>
          </div>
        )}
      </div>

      {/* Inverted Steering Warning */}
      {phase === 'racing' && hud.invertTime > 0 && (
        <div className="pointer-events-none absolute top-16 left-1/2 z-20 -translate-x-1/2 rounded-xl border-2 border-ink bg-red-600 px-4 py-1.5 text-xs font-black uppercase text-white shadow-[3px_3px_0_#111] animate-bounce">
          🍋 NIMBU MIRCHI! STEERING INVERTED ({hud.invertTime.toFixed(1)}s)
        </div>
      )}

      {/* Event Toast Popup (lowered on mobile so it clears the FINISH HUD card) */}
      {eventToast && phase === 'racing' && (
        <div
          key={eventToast.id}
          className={`pointer-events-none absolute top-[38%] left-1/2 z-20 max-w-[90%] -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-ink px-4 py-1 text-center text-xs font-black shadow-[3px_3px_0_#111] sm:top-[26%] ${
            eventToast.tone === 'bad'
              ? 'bg-red-600 text-white'
              : eventToast.tone === 'horn'
                ? 'bg-saffron text-ink'
                : 'bg-emerald-500 text-white'
          }`}
        >
          {eventToast.text}
        </div>
      )}

      {/* Countdown Banner (3, 2, 1, GO!) */}
      {(phase === 'countdown' || (phase === 'racing' && countdownText === 'GO!')) && countdownText && (
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
          <span className="-skew-x-6 rounded-2xl border-4 border-ink bg-saffron px-10 py-3 text-6xl font-black text-ink shadow-[8px_8px_0_#111]">
            {countdownText}
          </span>
        </div>
      )}

      {/* Intro Overlay — Comic Poster Style! */}
      {phase === 'intro' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/55 px-4 text-center backdrop-blur-[2px]">
          <span className="mb-2 -skew-x-6 rounded-lg border-2 border-ink bg-amber-300 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-ink shadow-[3px_3px_0_#111]">
            3D Indian Street Chaos · Free WebGL
          </span>
          <h2 className="text-4xl font-black uppercase tracking-tight text-white drop-shadow-[4px_4px_0_#111] sm:text-5xl">
            Galli <span className="text-saffron">Race 3D</span>
          </h2>
          <p className="mt-2 max-w-md text-xs font-bold text-cream/95 sm:text-sm">
            Race your Kachra Gaadi across {city.name}, grab Garam Chai turbo,
            honk cows off the road, dodge Nimbu Mirchi traps, and blast the
            rival buggy with ₹500 E-Challans!
          </p>

          <div className="mt-4 flex flex-wrap justify-center gap-1.5 max-w-lg">
            {KALESH_PICKUP_LEGEND.map((item) => (
              <span
                key={item.id}
                className="rounded-lg border-2 border-ink bg-white/95 px-2 py-1 text-[10px] font-extrabold text-ink shadow-[2px_2px_0_#111]"
              >
                {item.icon} {item.label}: <span className="opacity-70">{item.effect}</span>
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={startRace}
            className="mt-5 -skew-x-6 cursor-pointer rounded-xl border-[3px] border-ink bg-red-600 px-8 py-3 text-lg font-black uppercase tracking-wide text-white shadow-[5px_5px_0_#111] transition-transform hover:scale-105 active:translate-y-0.5"
          >
            PLAY GALLI RACE! →
          </button>
        </div>
      )}

      {/* Pause Overlay */}
      {phase === 'paused' && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-slate-950/75 px-4 text-center backdrop-blur-xs">
          <span className="-skew-x-6 rounded-lg border-2 border-ink bg-amber-300 px-4 py-1 text-xs font-black uppercase text-ink">
            Race Paused
          </span>
          <h3 className="mt-2 text-3xl font-black text-white">Galli Race 3D ⏸</h3>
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
              onClick={startRace}
              className="cursor-pointer rounded-xl border-[3px] border-ink bg-saffron px-5 py-2 text-sm font-black uppercase text-ink shadow-[4px_4px_0_#111]"
            >
              Restart (R) ↻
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

      {/* Finish Overlay */}
      {phase === 'finished' && result && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-slate-950/70 px-4 text-center backdrop-blur-sm">
          <span className="-skew-x-6 rounded-lg border-2 border-ink bg-saffron px-4 py-1 text-xs font-black uppercase text-ink shadow-[3px_3px_0_#111]">
            {result.wonRace ? '🏆 1st Place! Race Won!' : '🏁 Finish Line Reached!'}
          </span>
          <h3 className="mt-3 text-3xl font-black text-white drop-shadow-[3px_3px_0_#111] sm:text-4xl">
            Score: <span className="text-amber-300">{result.score}</span>
          </h3>
          <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs font-black">
            <span className="rounded-lg border-2 border-ink bg-white px-3 py-1 text-ink">
              ⏱ {result.timeSeconds.toFixed(1)}s
            </span>
            <span className="rounded-lg border-2 border-ink bg-emerald-400 px-3 py-1 text-ink">
              🗑️ {result.bagsCollected} Bags
            </span>
            <span className="rounded-lg border-2 border-ink bg-sky-300 px-3 py-1 text-ink">
              🩴 {result.challansLanded} Challans
            </span>
            {lastRoundInfo?.gameId === 'kalesh' && lastRoundInfo.xpEarned > 0 && (
              <span className="rounded-lg border-2 border-ink bg-saffron px-3 py-1 text-ink">
                +{lastRoundInfo.xpEarned} XP{lastRoundInfo.streak >= 2 ? ` · 🔥x${lastRoundInfo.streak}` : ''}
              </span>
            )}
          </div>
          <p className="mt-2 max-w-md text-xs font-bold text-cream/90">
            {result.score <= 0 && !result.wonRace && result.bagsCollected === 0 && result.challansLanded === 0
              ? 'Hold W / ↑ to accelerate, grab bags & fire E-Challans next run to earn XP!'
              : `XP & Cleanliness added to ${city.name}! Check the map & leaderboard below.`}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={startRace}
              className="-skew-x-6 cursor-pointer rounded-xl border-[3px] border-ink bg-emerald-500 px-7 py-2.5 text-base font-black uppercase text-white shadow-[5px_5px_0_#111] hover:scale-105"
            >
              Race Again (R) ↻
            </button>
            {onReturnHub && (
              <button
                type="button"
                onClick={onReturnHub}
                className="-skew-x-6 cursor-pointer rounded-xl border-[3px] border-ink bg-white px-6 py-2.5 text-sm font-black uppercase text-ink shadow-[5px_5px_0_#111] hover:scale-105"
              >
                Mera Shehar 3D 🏙️
              </button>
            )}
          </div>
        </div>
      )}

      {/* Bottom-Left Desktop Keycaps (stay crisp inside viewport) */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-20 hidden flex-wrap gap-1.5 text-[10px] font-black md:flex">
        {[
          ['A/D', 'Steer'],
          ['W/S', 'Speed'],
          ['SHIFT', 'Drift'],
          ['SPACE', 'E-Challan'],
          ['H', 'Horn'],
          ['R', 'Restart'],
        ].map(([key, label]) => (
          <span
            key={key}
            className="rounded-md border border-white/25 bg-slate-950/75 px-2 py-0.5 text-cream"
          >
            <kbd className="font-mono text-saffron">{key}</kbd> {label}
          </span>
        ))}
      </div>

      {/* Bottom-Right Live Circular GPS Minimap (hidden on intro poster so CTA stays crisp!) */}
      <canvas
        ref={minimapRef}
        width={112}
        height={112}
        className={`pointer-events-none absolute right-2.5 bottom-2.5 z-20 h-20 w-20 rounded-full shadow-[4px_4px_0_#111] sm:right-3 sm:bottom-3 sm:h-28 sm:w-28 ${phase === 'intro' ? 'hidden' : 'block'}`}
      />
      </div>

      {/* Mobile Touch Controls Bar — sits cleanly BELOW canvas wrapper so buttons never touch minimap */}
      {phase === 'racing' && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-saffron/40 bg-slate-950 px-3 py-2.5 md:hidden">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onPointerDown={() => triggerTouch('left', true)}
              onPointerUp={() => triggerTouch('left', false)}
              onPointerLeave={() => triggerTouch('left', false)}
              onPointerCancel={() => triggerTouch('left', false)}
              className="cursor-pointer rounded-xl border-2 border-ink bg-white px-4 py-2.5 text-base font-black text-ink shadow-[2px_2px_0_#111] active:bg-saffron"
            >
              ◀
            </button>
            <button
              type="button"
              onPointerDown={() => triggerTouch('right', true)}
              onPointerUp={() => triggerTouch('right', false)}
              onPointerLeave={() => triggerTouch('right', false)}
              onPointerCancel={() => triggerTouch('right', false)}
              className="cursor-pointer rounded-xl border-2 border-ink bg-white px-4 py-2.5 text-base font-black text-ink shadow-[2px_2px_0_#111] active:bg-saffron"
            >
              ▶
            </button>
            <button
              type="button"
              onPointerDown={() => triggerTouch('drift', true)}
              onPointerUp={() => triggerTouch('drift', false)}
              onPointerLeave={() => triggerTouch('drift', false)}
              onPointerCancel={() => triggerTouch('drift', false)}
              className="cursor-pointer rounded-xl border-2 border-ink bg-amber-300 px-3 py-2.5 text-xs font-black text-ink shadow-[2px_2px_0_#111] active:scale-95"
            >
              ⚡ Drift
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onPointerDown={() => triggerTouch('down', true)}
              onPointerUp={() => triggerTouch('down', false)}
              onPointerLeave={() => triggerTouch('down', false)}
              onPointerCancel={() => triggerTouch('down', false)}
              className="cursor-pointer rounded-xl border-2 border-ink bg-red-500 px-3 py-2.5 text-xs font-black text-white shadow-[2px_2px_0_#111] active:scale-95"
            >
              🛑 Brake
            </button>
            <button
              type="button"
              onClick={() => triggerAction('fireQueued')}
              className="cursor-pointer rounded-xl border-2 border-ink bg-sky-400 px-3 py-2.5 text-xs font-black text-ink shadow-[2px_2px_0_#111] active:scale-95"
            >
              🩴 Fire
            </button>
            <button
              type="button"
              onClick={() => triggerAction('hornQueued')}
              className="cursor-pointer rounded-xl border-2 border-ink bg-saffron px-3 py-2.5 text-xs font-black text-ink shadow-[2px_2px_0_#111] active:scale-95"
            >
              📯 Horn
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

export default SwachhKaleshGame
