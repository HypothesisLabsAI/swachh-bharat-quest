import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { drawKaleshMinimap } from '../game/kaleshMinimap'
import {
  buildAutoRickshaw,
  buildCow,
  buildGhostTruck,
  buildMonsoonRain,
  buildPickupMesh,
  buildPlayerTruck,
  buildRaceWorld,
  buildRivalBuggy,
} from '../game/kaleshWorldBuilder'
import {
  KALESH_PICKUP_LEGEND,
  LANE_POSITIONS,
  RACE_LENGTH_METERS,
  ROAD_WIDTH,
  WEATHER_MOODS,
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

function getPbStorageKey(cityId = '', scope = 'guest') {
  return scope && scope !== 'guest'
    ? `swachh-bharat-quest-pb-race-v1:${scope}:${cityId}`
    : `swachh-bharat-quest-pb-race-v1:${cityId}`
}

function loadCityPbTime(cityId = '', scope = 'guest') {
  if (typeof localStorage === 'undefined' || !cityId) return null
  try {
    const val = Number(localStorage.getItem(getPbStorageKey(cityId, scope)))
    return Number.isFinite(val) && val > 5 && val < 600 ? val : null
  } catch {
    return null
  }
}

function saveCityPbTime(cityId = '', timeSeconds = 0, scope = 'guest') {
  if (typeof localStorage === 'undefined' || !cityId) return
  if (!Number.isFinite(timeSeconds) || timeSeconds <= 5 || timeSeconds >= 600) return
  try {
    localStorage.setItem(
      getPbStorageKey(cityId, scope),
      String(Number(timeSeconds.toFixed(2))),
    )
  } catch {
    // Ignore storage errors.
  }
}

function SwachhKaleshGame({ city, scope = 'guest', onComplete, onReturnHub, lastRoundInfo }) {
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

  const [phase, setPhase] = useState('intro') // 'intro' | 'countdown' | 'racing' | 'paused' | 'finished'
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
    draftPct: 0,
    pbGap: null,
    elapsed: 0,
  })
  const [result, setResult] = useState(null)
  const toastTimerRef = useRef(null)
  const finishCbRef = useRef(onComplete)
  finishCbRef.current = onComplete

  const theme = getCityTheme(city?.id)
  const mood = WEATHER_MOODS[theme.weatherMood] || WEATHER_MOODS['crisp-morning']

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
      draftPct: 0,
      pbGap: null,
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
      clearInputs()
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
      60,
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

    // Static instanced city corridor (road, curbs, metro viaduct, shops, trees & gantries)
    const { groundMat, lampBulbMat, metroTrain } = buildRaceWorld(scene, city, theme)

    // Player Truck + Rival Buggy
    const playerRig = buildPlayerTruck(theme)
    scene.add(playerRig.group)

    const rival = buildRivalBuggy(theme)
    scene.add(rival)

    const ghostTruck = buildGhostTruck()
    scene.add(ghostTruck)

    const rainPoints = mood.hasRain ? buildMonsoonRain(260) : null
    if (rainPoints) scene.add(rainPoints)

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
      let obsIdx = 0
      for (let z = -98; z > -RACE_LENGTH_METERS + 70; z -= 68, obsIdx++) {
        const lane = LANE_POSITIONS[Math.floor(Math.random() * 3)]
        const isCow = Math.random() > 0.58
        const isOncoming = !isCow && z < -520 && obsIdx % 2 === 0
        const mesh = isCow ? buildCow() : buildAutoRickshaw()
        if (isOncoming) mesh.rotation.y = Math.PI
        mesh.position.set(lane, 0, z)
        scene.add(mesh)
        occupiedSlots.push({ lane, z })
        obstacles.push({
          kind: isCow ? 'cow' : 'auto',
          oncoming: isOncoming,
          mesh,
          x: lane,
          z,
          baseSpeed: isCow ? 0 : isOncoming ? -9.5 : 12 + Math.random() * 8,
          clearedByHorn: false,
          hit: false,
          nearMissed: false,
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
      draftCharge: 0,
      draftCooldown: 0,
      shake: 0,
      pbTime: loadCityPbTime(city.id, scope),
      hasOncoming: false,
      waveWarned: false,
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
      sim.draftCharge = 0
      sim.draftCooldown = 0
      sim.shake = 0
      sim.pbTime = loadCityPbTime(city.id, scope)
      sim.waveWarned = false
      ghostTruck.visible = false
      sim.countdown = 3.0
      sim.lastBeat = 4
      sim.elapsed = 0
      camera.fov = 60
      camera.updateProjectionMatrix()
      playerRig.group.position.set(0, 0, 0)
      playerRig.group.rotation.set(0, 0, 0)
      rival.position.set(sim.rivalX, 0, sim.rivalZ)
      populateCourse()
      sim.hasOncoming = obstacles.some((o) => o.oncoming)
    }

    resetSimulation()

    // Keyboard controls (ignore events while dialogs are open or typing in form inputs!)
    function onKeyDown(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (
        document.querySelector('[role="dialog"]') ||
        e.target?.closest?.('input, textarea, select, [contenteditable="true"]')
      ) {
        return
      }
      const k = e.key.toLowerCase()
      const curPhase = controlRef.current.phase
      if ((k === 'p' || e.key === 'Escape') && !e.repeat) {
        if (curPhase === 'racing' || curPhase === 'paused') {
          e.preventDefault()
          togglePause()
          return
        }
      }
      if (curPhase === 'finished' && !e.repeat) {
        if (k === 'r') {
          startRace()
          return
        }
        if (
          (k === ' ' || e.key === 'Enter') &&
          !e.target?.closest?.('button, a, [role="tab"]')
        ) {
          e.preventDefault()
          startRace()
          return
        }
      }
      if (k === 'r' && !e.repeat && (curPhase === 'racing' || curPhase === 'paused')) {
        startRace()
        return
      }
      if (curPhase !== 'racing' && curPhase !== 'countdown') return
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
        e.preventDefault()
      }
      if (k === 'a' || k === 'arrowleft') inputRef.current.left = true
      if (k === 'd' || k === 'arrowright') inputRef.current.right = true
      if (k === 'w' || k === 'arrowup') inputRef.current.up = true
      if (k === 's' || k === 'arrowdown') inputRef.current.down = true
      if (k === 'shift') {
        if (!e.repeat && !inputRef.current.drift && curPhase === 'racing') {
          playDriftWhoosh()
        }
        inputRef.current.drift = true
      }
      if (e.repeat || curPhase !== 'racing') return
      if (k === ' ') inputRef.current.fireQueued = true
      if (k === 'h') inputRef.current.hornQueued = true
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

    // Hoisted reusable vectors & colors so animate() makes zero per-frame allocations
    const nightBgColor = new THREE.Color(0x0f1730)
    const dayBgColor = new THREE.Color(mood.dayBg)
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
        fog.color.setHex(isNight ? 0x0f1730 : mood.dayFog)
        fog.density = isNight ? (mood.hasRain ? 0.0082 : 0.0068) : mood.dayFogDensity
        hemiLight.intensity = isNight ? 0.65 : mood.hemiIntensity
        dirLight.intensity = isNight ? 0.6 : mood.dirIntensity
        groundMat.color.setHex(isNight ? 0x1e293b : mood.groundColor)
        lampBulbMat.emissiveIntensity = isNight ? 2.2 : 0.15
      }

      // Lightweight 3D monsoon rain particles for misty coastal cities
      if (rainPoints) {
        const posAttr = rainPoints.geometry.getAttribute('position')
        const arr = posAttr.array
        for (let i = 1; i < arr.length; i += 3) {
          arr[i] -= dt * 30
          if (arr[i] < 0) arr[i] = 22
        }
        posAttr.needsUpdate = true
        rainPoints.position.z = sim.pz - 18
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
        if (sim.draftCooldown > 0) sim.draftCooldown = Math.max(0, sim.draftCooldown - dt)
        if (sim.shake > 0) sim.shake = Math.max(0, sim.shake - dt * 2.5)
        if (sim.rivalStun > 0) sim.rivalStun = Math.max(0, sim.rivalStun - dt)

        // Slipstream Drafting behind rival buggy (Delivery Kalesh chase feel!)
        const distBehindRival = sim.pz - sim.rivalZ
        const alignedWithRival = Math.abs(sim.px - sim.rivalX) < 3.0
        const canDraft =
          sim.rivalStun <= 0 &&
          sim.draftCooldown <= 0 &&
          inputRef.current.up &&
          sim.speed >= 28 &&
          alignedWithRival &&
          distBehindRival >= 6 &&
          distBehindRival <= 26
        if (canDraft) {
          sim.draftCharge = Math.min(1, sim.draftCharge + dt * 0.9)
          if (sim.draftCharge >= 1) {
            sim.draftCharge = 0
            sim.draftCooldown = 2.0
            sim.score += 30
            sim.chaiTime = Math.max(sim.chaiTime, 0.8)
            playDriftWhoosh()
            showToast('💨 +30 SLIPSTREAM BOOST!', 'horn')
          }
        } else {
          sim.draftCharge = Math.max(0, sim.draftCharge - dt * 0.65)
        }

        // Speed & acceleration: coasting caps at 26 m/s so AFK loses; pressing W/↑ hits 44 m/s (49 drafting, 64 w/ Chai)!
        const cruiseCap = inputRef.current.up ? (canDraft ? 49 : 44) : 26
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
        const prevPz = sim.pz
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

        // Personal-Best Ghost Truck glides along your saved best finish pace
        let ghostZ = null
        if (sim.pbTime) {
          ghostZ = -Math.min(RACE_LENGTH_METERS, (sim.elapsed / sim.pbTime) * RACE_LENGTH_METERS)
          ghostTruck.visible = true
          ghostTruck.position.set(-2.4, 0, ghostZ)
        } else {
          ghostTruck.visible = false
        }

        if (!sim.waveWarned && sim.hasOncoming && sim.pz < -360) {
          sim.waveWarned = true
          showToast('⚠️ ONCOMING TRAFFIC WAVE AHEAD!', 'bad')
        }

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
            sim.shake = Math.max(sim.shake, 0.32)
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
                  sim.shake = Math.max(sim.shake, 0.25)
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

        // Move traffic autos & cows cleared by horn (with oncoming lane blocking + swept collision!)
        for (const obs of obstacles) {
          const prevObsZ = obs.z
          if (obs.kind === 'auto') {
            if (obs.oncoming) {
              const blocked = obstacles.some(
                (other) =>
                  other !== obs &&
                  !other.hit &&
                  !other.clearedByHorn &&
                  Math.abs(other.x - obs.x) < 2.2 &&
                  other.z > obs.z &&
                  other.z - obs.z < 9,
              )
              if (!blocked) obs.z -= obs.baseSpeed * dt
            } else {
              obs.z -= obs.baseSpeed * dt
            }
            obs.mesh.position.z = obs.z
          } else if (obs.clearedByHorn) {
            const targetX = obs.x >= 0 ? ROAD_WIDTH / 2 + 2.5 : -ROAD_WIDTH / 2 - 2.5
            obs.x = THREE.MathUtils.lerp(obs.x, targetX, dt * 3.5)
            obs.mesh.position.x = obs.x
          }

          const prevRel = prevObsZ - prevPz
          const currRel = obs.z - sim.pz
          const hitWindow =
            Math.min(Math.abs(prevRel), Math.abs(currRel)) < 3.4 ||
            (prevRel < 0 && currRel > 0)
          const nearMissWindow = prevRel <= 3.1 && currRel > 0 && currRel < 5.2

          if (!obs.hit && !obs.clearedByHorn && Math.abs(sim.px - obs.x) < 2.25 && hitWindow) {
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
          } else if (!obs.hit && !obs.clearedByHorn && !obs.nearMissed && sim.speed >= 30) {
            const dx = Math.abs(sim.px - obs.x)
            if (dx >= 2.25 && dx < 3.55 && nearMissWindow) {
              obs.nearMissed = true
              sim.score += 40
              playDriftWhoosh()
              showToast('⚡ +40 NEAR MISS!', 'horn')
            }
          }
        }

        // Smooth dynamic chase camera with Chai FOV surge (60 -> 73) + micro-shake!
        const targetFov = sim.chaiTime > 0 ? 73 : 60 + Math.min(5, (sim.speed / 44) * 5)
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
          const isNewPb =
            sim.elapsed > 5 && (!sim.pbTime || sim.elapsed < sim.pbTime)
          if (isNewPb) {
            sim.pbTime = sim.elapsed
            saveCityPbTime(city.id, sim.elapsed, scope)
          }
          const raceResult = {
            wonRace,
            isNewPb,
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
            draftPct: Math.round(sim.draftCharge * 100),
            pbGap: ghostZ !== null ? Math.round(ghostZ - sim.pz) : null,
            elapsed: sim.elapsed,
          })
        }
      }

      renderer.render(scene, camera)
      if (curPhase === 'racing' || curPhase === 'countdown') {
        drawKaleshMinimap(minimapRef.current, {
          sim,
          pickups,
          obstacles,
          raceLength: RACE_LENGTH_METERS,
        })
      }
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
  }, [city.id, scope])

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
        </div>
      )}

      {/* Top responsive HUD bar — prevents Night/Full from overlapping FINISH card on mobile */}
      <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-30 flex flex-wrap items-start justify-between gap-2 sm:inset-x-3 sm:top-3">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          <span className="rounded-lg border-2 border-ink bg-saffron px-2 py-1 text-[10px] font-black uppercase text-ink shadow-[2px_2px_0_#111] sm:px-2.5 sm:text-[11px]">
            {city.name} · {theme.roadLabel} · {mood.badge}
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
            {hud.pbGap !== null && (
              <div className="flex justify-between gap-2">
                <span className="text-sky-300">👻 PB</span>
                <span className="font-mono">
                  {hud.pbGap > 0 ? `+${hud.pbGap}m` : `${hud.pbGap}m`}
                </span>
              </div>
            )}
            <div className="my-1 border-t border-white/15" />
            <div className="flex justify-between gap-2">
              <span>🗑️ {hud.bags} · 🩴 {hud.ammo}</span>
              <span className="text-amber-300">x{hud.combo}</span>
            </div>
            <div className="text-right text-xs font-black text-saffron">
              {hud.score} pts
            </div>
            {hud.draftPct > 0 && (
              <div className="mt-1">
                <div className="flex justify-between text-[9px] font-black text-sky-300">
                  <span>💨 DRAFT</span>
                  <span>{hud.draftPct}%</span>
                </div>
                <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                  <div
                    className="h-full rounded-full bg-sky-400 transition-all duration-75"
                    style={{ width: `${hud.draftPct}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Active Trap / Effect Pills — bottom-left on mobile (clears FINISH card & minimap), top-center on desktop */}
      {phase === 'racing' && (hud.splatTime > 0 || hud.invertTime > 0) && (
        <div className="pointer-events-none absolute bottom-3 left-2.5 z-20 flex max-w-[calc(100%-108px)] flex-col items-start gap-1.5 sm:top-16 sm:bottom-auto sm:left-1/2 sm:max-w-[60%] sm:-translate-x-1/2 sm:items-center">
          {hud.splatTime > 0 && (
            <p className="rounded-full border-2 border-ink bg-orange-500 px-3 py-1 text-[11px] font-black text-white shadow-[2px_2px_0_#111] sm:text-xs">
              PICHKARI SPLAT! {hud.splatTime.toFixed(1)}s
            </p>
          )}
          {hud.invertTime > 0 && (
            <p className="rounded-xl border-2 border-ink bg-red-600 px-3 py-1 text-[11px] font-black uppercase text-white shadow-[3px_3px_0_#111] animate-bounce sm:px-4 sm:py-1.5 sm:text-xs">
              🍋 NIMBU MIRCHI! INVERTED ({hud.invertTime.toFixed(1)}s)
            </p>
          )}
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
              ⏱ {result.timeSeconds.toFixed(1)}s{result.isNewPb ? ' · NEW PB!' : ''}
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
              Race Again (R / Space) ↻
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

      {/* Bottom-Left Desktop Keycaps — pulse briefly in first 3.8s of racing ("Show, Don't Tell") */}
      <div
        className={`pointer-events-none absolute bottom-3 left-3 z-20 hidden flex-wrap gap-1.5 rounded-lg text-[10px] font-black transition-all md:flex ${
          phase === 'racing' && hud.elapsed < 3.8
            ? 'animate-pulse bg-slate-950/60 p-1 ring-2 ring-saffron'
            : ''
        }`}
      >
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
              className="sbq-btn-juice cursor-pointer rounded-xl border-2 border-ink bg-amber-300 px-3 py-2.5 text-xs font-black text-ink shadow-[2px_2px_0_#111]"
            >
              ⚡ Drift
            </button>
            <button
              type="button"
              onPointerDown={() => triggerTouch('up', true)}
              onPointerUp={() => triggerTouch('up', false)}
              onPointerLeave={() => triggerTouch('up', false)}
              onPointerCancel={() => triggerTouch('up', false)}
              className="sbq-btn-juice cursor-pointer rounded-xl border-2 border-ink bg-emerald-400 px-3 py-2.5 text-xs font-black text-ink shadow-[2px_2px_0_#111]"
            >
              ⛽ Gas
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
