import * as THREE from 'three'
import {
  KALESH_SHOP_LABELS,
  LANE_WIDTH,
  RACE_LENGTH_METERS,
  ROAD_WIDTH,
} from './swachhKaleshConfig'

// Create a crisp canvas texture for desi shop signs & highway gantries.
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
  ctx.fillText(text, width / 2, height / 2 + 2, width - 24)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

// Build our chunky stylized 3D Kachra Gaadi (player truck).
export function buildPlayerTruck(theme) {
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

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.55, 5.1), darkMat)
  chassis.position.set(0, 0.65, 0)
  group.add(chassis)

  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.55, 1.9), bodyMat)
  cab.position.set(0, 1.65, -1.3)
  group.add(cab)

  const visor = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.22, 2.05), trimMat)
  visor.position.set(0, 2.5, -1.32)
  group.add(visor)

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.72, 0.12), glassMat)
  windshield.position.set(0, 1.86, -2.25)
  group.add(windshield)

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

  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff9933,
    emissive: 0xff9933,
    emissiveIntensity: 2.0,
  })
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.28, 12), beaconMat)
  beacon.position.set(0, 2.74, -1.3)
  group.add(beacon)

  const hlGeo = new THREE.BoxGeometry(0.45, 0.24, 0.1)
  const hlLeft = new THREE.Mesh(hlGeo, lightMat)
  hlLeft.position.set(-0.82, 1.15, -2.28)
  const hlRight = new THREE.Mesh(hlGeo, lightMat)
  hlRight.position.set(0.82, 1.15, -2.28)
  group.add(hlLeft, hlRight)

  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.4,
  })
  const tlGeo = new THREE.BoxGeometry(0.45, 0.22, 0.1)
  const tlLeft = new THREE.Mesh(tlGeo, tailMat)
  tlLeft.position.set(-0.82, 1.05, 2.38)
  const tlRight = new THREE.Mesh(tlGeo, tailMat)
  tlRight.position.set(0.82, 1.05, 2.38)
  group.add(tlLeft, tlRight)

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
export function buildAutoRickshaw() {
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
  const w3 = new THREE.Mesh(wheelGeo, darkMat)
  w3.position.set(0.85, 0.32, 0.85)
  g.add(base, top, roof, w1, w2, w3)
  return g
}

// Build a cheeky blocky low-poly VIP Road Cow.
export function buildCow() {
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

// Build the rival red Litter-Buggy racing bot with a city-themed accent stripe & spoiler!
export function buildRivalBuggy(theme = null) {
  const g = new THREE.Group()
  const accentColor = theme?.rivalAccent ?? theme?.accentColor ?? 0xfacc15
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 })
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 })
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.35,
    roughness: 0.35,
  })
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.95, 4.0), redMat)
  base.position.set(0, 0.9, 0)
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.22, 4.06), accentMat)
  stripe.position.set(0, 1.02, 0)
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.0, 1.8), darkMat)
  cabin.position.set(0, 1.8, -0.5)
  const spoiler = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.16, 0.45), accentMat)
  spoiler.position.set(0, 1.72, 1.72)
  const strutGeo = new THREE.BoxGeometry(0.14, 0.34, 0.18)
  const strutL = new THREE.Mesh(strutGeo, darkMat)
  strutL.position.set(-0.78, 1.5, 1.72)
  const strutR = new THREE.Mesh(strutGeo, darkMat)
  strutR.position.set(0.78, 1.5, 1.72)
  const siren = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.28, 0.4),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xef4444,
      emissiveIntensity: 1.8,
    }),
  )
  siren.position.set(0, 2.45, -0.5)
  g.add(base, stripe, cabin, strutL, strutR, spoiler, siren)
  return g
}

// Translucent cyan ghost truck for racing your own Personal Best pace!
export function buildGhostTruck() {
  const g = new THREE.Group()
  const ghostMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  })
  const wireMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    wireframe: true,
    transparent: true,
    opacity: 0.55,
  })
  const bodyGeo = new THREE.BoxGeometry(2.3, 1.85, 4.7)
  const body = new THREE.Mesh(bodyGeo, ghostMat)
  body.position.set(0, 1.35, 0)
  const wire = new THREE.Mesh(bodyGeo, wireMat)
  wire.position.set(0, 1.35, 0)
  g.add(body, wire)
  g.visible = false
  return g
}

// Single lightweight Points particle system for monsoon city rain.
export function buildMonsoonRain(count = 260) {
  const positions = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 44
    positions[i * 3 + 1] = Math.random() * 22
    positions[i * 3 + 2] = (Math.random() - 0.5) * 70
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const mat = new THREE.PointsMaterial({
    color: 0xe0f2fe,
    size: 0.28,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  })
  const points = new THREE.Points(geo, mat)
  return points
}

// Build glowing pickup / trap item with signature ground ring!
export function buildPickupMesh(type) {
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

// Build static city corridor using GPU InstancedMesh + cached shop sign CanvasTextures!
export function buildRaceWorld(scene, city, theme) {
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

  // Instanced lane dashes & alternating curbs (3 draw calls total!)
  const roadStepCount = Math.floor((30 - (-RACE_LENGTH_METERS - 120)) / 10) + 1
  const dashGeo = new THREE.PlaneGeometry(0.32, 4.6)
  dashGeo.rotateX(-Math.PI / 2)
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xfff8ec, transparent: true, opacity: 0.85 })
  const dashInst = new THREE.InstancedMesh(dashGeo, dashMat, roadStepCount * 2)

  const curbGeo = new THREE.BoxGeometry(0.8, 0.35, 6)
  const curbMatA = new THREE.MeshStandardMaterial({ color: 0xff9933 })
  const curbMatB = new THREE.MeshStandardMaterial({ color: 0x111827 })
  const curbInstA = new THREE.InstancedMesh(curbGeo, curbMatA, roadStepCount * 2)
  const curbInstB = new THREE.InstancedMesh(curbGeo, curbMatB, roadStepCount * 2)

  const dummy = new THREE.Object3D()
  let dashIdx = 0
  let curbAIdx = 0
  let curbBIdx = 0

  for (let z = 30; z > -RACE_LENGTH_METERS - 120; z -= 10) {
    dummy.position.set(-LANE_WIDTH / 2, 0.03, z)
    dummy.scale.set(1, 1, 1)
    dummy.updateMatrix()
    dashInst.setMatrixAt(dashIdx++, dummy.matrix)

    dummy.position.set(LANE_WIDTH / 2, 0.03, z)
    dummy.updateMatrix()
    dashInst.setMatrixAt(dashIdx++, dummy.matrix)

    const targetCurb = Math.abs(Math.round(z / 10)) % 2 === 0 ? curbInstA : curbInstB
    const isA = targetCurb === curbInstA
    dummy.position.set(-ROAD_WIDTH / 2 - 0.4, 0.17, z)
    dummy.updateMatrix()
    targetCurb.setMatrixAt(isA ? curbAIdx++ : curbBIdx++, dummy.matrix)

    dummy.position.set(ROAD_WIDTH / 2 + 0.4, 0.17, z)
    dummy.updateMatrix()
    targetCurb.setMatrixAt(isA ? curbAIdx++ : curbBIdx++, dummy.matrix)
  }
  dashInst.count = dashIdx
  curbInstA.count = curbAIdx
  curbInstB.count = curbBIdx
  dashInst.instanceMatrix.needsUpdate = true
  curbInstA.instanceMatrix.needsUpdate = true
  curbInstB.instanceMatrix.needsUpdate = true
  dashInst.computeBoundingSphere()
  curbInstA.computeBoundingSphere()
  curbInstB.computeBoundingSphere()
  scene.add(dashInst, curbInstA, curbInstB)

  // Elevated Metro Viaduct + Instanced Pillars + Moving Train
  const viaduct = new THREE.Mesh(
    new THREE.BoxGeometry(5.5, 1.3, totalLength),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7 }),
  )
  viaduct.position.set(17.5, 13.5, -totalLength / 2 + 60)
  scene.add(viaduct)

  const pillarCount = Math.floor((RACE_LENGTH_METERS + 80) / 42) + 1
  const pillarInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1.7, 13.5, 1.7),
    new THREE.MeshStandardMaterial({ color: 0x475569 }),
    pillarCount,
  )
  let pIdx = 0
  for (let z = 0; z > -RACE_LENGTH_METERS - 80; z -= 42) {
    dummy.position.set(17.5, 6.75, z)
    dummy.scale.set(1, 1, 1)
    dummy.updateMatrix()
    pillarInst.setMatrixAt(pIdx++, dummy.matrix)
  }
  pillarInst.count = pIdx
  pillarInst.instanceMatrix.needsUpdate = true
  pillarInst.computeBoundingSphere()
  scene.add(pillarInst)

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

  // Shared geometries & materials for roadside buildings, trees, streetlamps & cached shop signs!
  const buildingGeo = new THREE.BoxGeometry(9, 1, 12)
  const buildingMats = theme.buildingColors.map(
    (col) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 }),
  )
  const signGeo = new THREE.PlaneGeometry(7.2, 1.8)
  const signMatCache = new Map()
  function getSignMaterial(text, bg) {
    const key = `${text}|${bg}`
    if (!signMatCache.has(key)) {
      signMatCache.set(
        key,
        new THREE.MeshBasicMaterial({ map: makeSignTexture(text, bg, '#FFF8EC') }),
      )
    }
    return signMatCache.get(key)
  }

  const sideCount = (Math.floor((10 - (-RACE_LENGTH_METERS - 60)) / 24) + 1) * 2
  const trunkInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.28, 0.36, 3.2, 6),
    new THREE.MeshStandardMaterial({ color: 0x78350f }),
    sideCount,
  )
  const crownInst = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(2.1, 0),
    new THREE.MeshStandardMaterial({ color: theme.treeColor, roughness: 0.7 }),
    sideCount,
  )
  const poleInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.12, 0.16, 7.2, 6),
    new THREE.MeshStandardMaterial({ color: 0x334155 }),
    sideCount,
  )
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 1.8,
  })
  const bulbInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.35, 8, 8),
    lampBulbMat,
    sideCount,
  )

  let propIdx = 0
  for (let z = 10, idx = 0; z > -RACE_LENGTH_METERS - 60; z -= 24, idx++) {
    for (const side of [-1, 1]) {
      const bHeight = 9 + ((idx * 7 + (side > 0 ? 3 : 1)) % 18)
      const mat = buildingMats[(idx + (side > 0 ? 2 : 0)) % buildingMats.length]
      const building = new THREE.Mesh(buildingGeo, mat)
      building.scale.set(1, bHeight, 1)
      building.position.set(side * (ROAD_WIDTH / 2 + 12 + (idx % 2) * 3), bHeight / 2, z)
      scene.add(building)

      if (idx % 2 === 0) {
        const shopText =
          KALESH_SHOP_LABELS[(idx + (side > 0 ? 3 : 0)) % KALESH_SHOP_LABELS.length]
        const sign = new THREE.Mesh(
          signGeo,
          getSignMaterial(shopText, side > 0 ? '#046A38' : '#E07A16'),
        )
        sign.position.set(side * (ROAD_WIDTH / 2 + 7.2 + (idx % 2) * 3), 3.2, z)
        sign.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2
        scene.add(sign)
      }

      const treeX = side * (ROAD_WIDTH / 2 + 3.2)
      dummy.scale.set(1, 1, 1)
      dummy.position.set(treeX, 1.6, z - 8)
      dummy.updateMatrix()
      trunkInst.setMatrixAt(propIdx, dummy.matrix)

      dummy.position.set(treeX, 4.3, z - 8)
      dummy.updateMatrix()
      crownInst.setMatrixAt(propIdx, dummy.matrix)

      dummy.position.set(side * (ROAD_WIDTH / 2 + 1.4), 3.6, z + 5)
      dummy.updateMatrix()
      poleInst.setMatrixAt(propIdx, dummy.matrix)

      dummy.position.set(side * (ROAD_WIDTH / 2 + 0.5), 7.2, z + 5)
      dummy.updateMatrix()
      bulbInst.setMatrixAt(propIdx, dummy.matrix)
      propIdx += 1
    }
  }
  trunkInst.count = propIdx
  crownInst.count = propIdx
  poleInst.count = propIdx
  bulbInst.count = propIdx
  trunkInst.instanceMatrix.needsUpdate = true
  crownInst.instanceMatrix.needsUpdate = true
  poleInst.instanceMatrix.needsUpdate = true
  bulbInst.instanceMatrix.needsUpdate = true
  trunkInst.computeBoundingSphere()
  crownInst.computeBoundingSphere()
  poleInst.computeBoundingSphere()
  bulbInst.computeBoundingSphere()
  scene.add(trunkInst, crownInst, poleInst, bulbInst)

  // City-specific signature roadside props (grounded lightweight InstancedMesh passes!)
  const style = theme.propStyle || 'gold-pylon'
  if (style === 'diya' || style === 'lantern' || style === 'wave-beacon' || style === 'gold-pylon' || style === 'wada-flag') {
    const propCount = (Math.floor((-40 - (-RACE_LENGTH_METERS - 40)) / 36) + 1) * 2
    const propGeo =
      style === 'diya'
        ? new THREE.ConeGeometry(0.38, 0.55, 8)
        : style === 'lantern'
          ? new THREE.OctahedronGeometry(0.55, 0)
          : style === 'wada-flag'
            ? new THREE.BoxGeometry(1.1, 0.72, 0.12)
            : new THREE.CylinderGeometry(0.22, 0.42, style === 'gold-pylon' ? 1.8 : 1.4, 6)
    const propColor =
      style === 'diya'
        ? 0xf59e0b
        : style === 'lantern'
          ? 0x2dd4bf
          : style === 'wave-beacon'
            ? 0x38bdf8
            : style === 'wada-flag'
              ? 0xea580c
              : 0xfacc15
    const propMat = new THREE.MeshStandardMaterial({
      color: propColor,
      emissive: propColor,
      emissiveIntensity: style === 'wada-flag' ? 0.3 : 1.2,
      roughness: 0.35,
    })
    const cityPropInst = new THREE.InstancedMesh(propGeo, propMat, propCount)
    const needsPole = style === 'lantern' || style === 'wada-flag'
    const poleHeight = style === 'wada-flag' ? 4.95 : 2.85
    const propPoleInst = needsPole
      ? new THREE.InstancedMesh(
          new THREE.CylinderGeometry(0.08, 0.11, poleHeight, 6),
          new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 }),
          propCount,
        )
      : null

    let cIdx = 0
    for (let z = -40; z > -RACE_LENGTH_METERS - 40 && cIdx < propCount; z -= 36) {
      for (const side of [-1, 1]) {
        if (cIdx >= propCount) break
        const y =
          style === 'diya'
            ? 0.345 + 0.275 // flush on curb top
            : style === 'lantern'
              ? 2.8
              : style === 'wada-flag'
                ? 4.6
                : style === 'gold-pylon'
                  ? 0.85 // height 1.8 flush on ground y = -0.05
                  : 0.65 // height 1.4 flush on ground y = -0.05
        const xOff = style === 'diya' ? ROAD_WIDTH / 2 + 0.4 : ROAD_WIDTH / 2 + 1.8
        dummy.scale.set(1, 1, 1)
        dummy.position.set(side * xOff, y, z)
        dummy.updateMatrix()
        cityPropInst.setMatrixAt(cIdx, dummy.matrix)

        if (propPoleInst) {
          const poleX = style === 'wada-flag' ? side * (xOff - 0.5) : side * xOff
          dummy.position.set(poleX, poleHeight / 2 - 0.05, z)
          dummy.updateMatrix()
          propPoleInst.setMatrixAt(cIdx, dummy.matrix)
        }
        cIdx += 1
      }
    }
    cityPropInst.count = cIdx
    cityPropInst.instanceMatrix.needsUpdate = true
    cityPropInst.computeBoundingSphere()
    scene.add(cityPropInst)
    if (propPoleInst) {
      propPoleInst.count = cIdx
      propPoleInst.instanceMatrix.needsUpdate = true
      propPoleInst.computeBoundingSphere()
      scene.add(propPoleInst)
    }
  } else if (style === 'tech-arch' || style === 'jharokha' || style === 'tram-wire') {
    const archZs = []
    for (let z = -190; z > -RACE_LENGTH_METERS + 90; z -= 180) archZs.push(z)
    if (archZs.length > 0) {
      const archY = style === 'tram-wire' ? 9.4 : 8.8
      const archGeo =
        style === 'tram-wire'
          ? new THREE.BoxGeometry(ROAD_WIDTH + 3.2, 0.28, 0.28)
          : new THREE.BoxGeometry(ROAD_WIDTH + 3.0, style === 'jharokha' ? 1.15 : 0.65, 0.65)
      const archColor =
        style === 'jharokha' ? 0xf472b6 : style === 'tram-wire' ? 0xfacc15 : 0xa855f7
      const archMat = new THREE.MeshStandardMaterial({
        color: archColor,
        emissive: archColor,
        emissiveIntensity: style === 'tram-wire' ? 0.55 : 1.0,
        roughness: 0.35,
      })
      const archInst = new THREE.InstancedMesh(archGeo, archMat, archZs.length)
      const pillarGeo = new THREE.BoxGeometry(0.45, archY + 0.05, 0.45)
      const pillarMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 })
      const archPillarInst = new THREE.InstancedMesh(pillarGeo, pillarMat, archZs.length * 2)
      let pIdx = 0
      archZs.forEach((z, idx) => {
        dummy.scale.set(1, 1, 1)
        dummy.position.set(0, archY, z)
        dummy.updateMatrix()
        archInst.setMatrixAt(idx, dummy.matrix)

        for (const side of [-1, 1]) {
          dummy.position.set(side * (ROAD_WIDTH / 2 + 1.45), (archY - 0.05) / 2, z)
          dummy.updateMatrix()
          archPillarInst.setMatrixAt(pIdx++, dummy.matrix)
        }
      })
      archInst.count = archZs.length
      archInst.instanceMatrix.needsUpdate = true
      archInst.computeBoundingSphere()
      archPillarInst.count = pIdx
      archPillarInst.instanceMatrix.needsUpdate = true
      archPillarInst.computeBoundingSphere()
      scene.add(archInst, archPillarInst)
    }
  }

  // Overhead City Highway Sign Gantry at 120m
  const gantryGeo = new THREE.BoxGeometry(0.6, 9, 0.6)
  const gantryMat = new THREE.MeshStandardMaterial({ color: 0x334155 })
  const gL = new THREE.Mesh(gantryGeo, gantryMat)
  gL.position.set(-ROAD_WIDTH / 2 - 1, 4.5, -120)
  const gR = new THREE.Mesh(gantryGeo, gantryMat)
  gR.position.set(ROAD_WIDTH / 2 + 1, 4.5, -120)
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
  const finGeo = new THREE.BoxGeometry(1.1, 10, 1.1)
  const finMat = new THREE.MeshStandardMaterial({ color: 0xff9933 })
  const finL = new THREE.Mesh(finGeo, finMat)
  finL.position.set(-ROAD_WIDTH / 2 - 0.5, 5, -RACE_LENGTH_METERS)
  const finR = new THREE.Mesh(finGeo, finMat)
  finR.position.set(ROAD_WIDTH / 2 + 0.5, 5, -RACE_LENGTH_METERS)
  const finBoard = new THREE.Mesh(
    new THREE.BoxGeometry(ROAD_WIDTH + 2.2, 3.0, 0.5),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture('SWACHH FINISH LINE 🏁', '#FACC15', '#1F2A24', 512, 96),
    }),
  )
  finBoard.position.set(0, 9.2, -RACE_LENGTH_METERS)
  scene.add(finL, finR, finBoard)

  return { groundMat, lampBulbMat, metroTrain }
}
