import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { CITIES } from './data/cities'
import { buildChallengeUrl, parseChallengeParams } from './engine/dailyChallenge'
import {
  applyCivicRapidFireResult,
  applyKachraGaadiResult,
  applyKaleshRaceResult,
  applyLandmarkDefenseResult,
  applyNalaBlitzResult,
  applyTrafficPatrolResult,
  buildCityShareText,
  clearSavedCityStates,
  createInitialCityStates,
  getCityStars,
  getRandomDesiQuip,
  hydrateCityStatesFromLeaderboard,
  resetCityState,
  saveCityStates,
} from './engine/cleanlinessEngine'
import {
  MAX_CITY_LEVEL,
  addCityXp,
  applyZoneCleanup,
  createEmptyDailyState,
  getCumulativeXpForLevel,
  getDailyChecklistStatus,
  getLevelProgressFromXp,
  getLocalDateKey,
  loadDailyStreak,
  recordDailyMissionProgress,
  saveDailyStreak,
  spawnDirtHurdle,
} from './engine/progressionEngine'
import {
  clearStoredSession,
  getStoredSession,
  isAuthTransitionInProgress,
  logoutUser,
  recoverSessionFromFirebaseUser,
  sanitizeText,
} from './services/authService'
import {
  POPULAR_INDIAN_CITIES,
  buildCustomCity,
  loadCustomCities,
  saveCustomCities,
} from './services/citySearchService'
import {
  ensureAnonymousPlayer,
  isFirebaseConfigured,
  watchAuthState,
} from './services/firebase'
import {
  buildDefaultLeaderboard,
  chunkMissionEvents,
  flushMissionBatch,
  loadPendingEvents,
  normalizeCoordinates,
  rankLeaderboardEntries,
  resetLocalLeaderboard,
  savePendingEvents,
  subscribeToLeaderboard,
} from './services/leaderboardService'
import {
  initCustomSoundSlots,
  isSoundEnabled,
  playClick,
  playDholCelebration,
  playFail,
  playSuccess,
  setSoundEnabled as persistSoundEnabled,
} from './services/soundEngine'
import GameHudBar from './components/GameHudBar'
import GameVfxOverlay from './components/GameVfxOverlay'
import GameInstructions from './components/GameInstructions'
import CityStatsPanel from './components/CityStatsPanel'

const LeaderboardPanel = lazy(() => import('./components/LeaderboardPanel'))
const AuthModal = lazy(() => import('./components/AuthModal'))
const SoundboardModal = lazy(() => import('./components/SoundboardModal'))
const CityHub3D = lazy(() => import('./components/CityHub3D'))
const SwachhKaleshGame = lazy(() => import('./components/SwachhKaleshGame'))
const TrafficPatrolGame = lazy(() => import('./components/TrafficPatrolGame'))
const LandmarkDefenseGame = lazy(() => import('./components/LandmarkDefenseGame'))
const KachraGaadiQuest = lazy(() => import('./components/KachraGaadiQuest'))
const NalaBlitzQuest = lazy(() => import('./components/NalaBlitzQuest'))
const DilemmaCard = lazy(() => import('./components/DilemmaCard'))
const IndiaMap = lazy(() => import('./components/IndiaMap'))

const ARCADE_MODES = [
  { id: 'hub', icon: '🏙️', label: 'Mera Shehar 3D', zoneId: null },
  { id: 'kalesh', icon: '🏎️', label: 'Galli Race 3D', zoneId: 'bazaar' },
  { id: 'traffic', icon: '🚦', label: 'Batti Tod Mat', zoneId: 'traffic' },
  { id: 'landmark', icon: '🩴', label: 'Chappal & Challan', zoneId: 'landmark' },
  { id: 'kachra', icon: '🚛', label: 'Gaadiwala Aaya!', zoneId: 'colony' },
  { id: 'nala', icon: '🌊', label: 'Nala Safai Rush', zoneId: 'nala' },
  { id: 'dilemma', icon: '🎤', label: 'Swachh Tamasha', zoneId: 'ward' },
]

const AUTO_HURDLE_INTERVAL_MS = 45000

function GameLoader({ label = 'Loading game...' }) {
  return (
    <div className="flex h-[340px] w-full items-center justify-center bg-slate-900 text-sm font-black text-saffron sm:h-[400px]">
      {label}
    </div>
  )
}

function buildMissionEvent(updatedCity, type, points) {
  const prog = getLevelProgressFromXp(updatedCity.totalXp || 0)
  const coords = normalizeCoordinates(updatedCity.coordinates)
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    cityId: updatedCity.id,
    cityName: updatedCity.name,
    cityState: updatedCity.state,
    ...(coords ? { coordinates: coords } : {}),
    type,
    points: Math.max(0, Math.round(points || 0)),
    cleanlinessScore: updatedCity.stats.cleanlinessScore,
    level: updatedCity.level || prog.level,
    levelLabel: prog.tier.label,
    timestamp: Date.now(),
  }
}

function App() {
  const initialSessionRef = useRef(undefined)
  if (initialSessionRef.current === undefined) {
    initialSessionRef.current = getStoredSession()
  }
  const initialScope = initialSessionRef.current?.uid || 'guest'

  const initialCustomRef = useRef(null)
  if (initialCustomRef.current === null) {
    initialCustomRef.current = loadCustomCities(initialScope)
  }

  const [customCities, setCustomCities] = useState(initialCustomRef.current)
  const customCitiesRef = useRef(customCities)
  customCitiesRef.current = customCities
  const allBaseCities = useMemo(
    () => [...CITIES, ...customCities].sort((a, b) => a.name.localeCompare(b.name)),
    [customCities],
  )
  const existingCityIds = useMemo(
    () => new Set(allBaseCities.map((c) => c.id)),
    [allBaseCities],
  )

  const [sessionUser, setSessionUser] = useState(initialSessionRef.current)
  const sessionUserRef = useRef(sessionUser)
  sessionUserRef.current = sessionUser
  const ownerScope = sessionUser?.uid || 'guest'

  const [showAuthModal, setShowAuthModal] = useState(false)
  const [showSoundboard, setShowSoundboard] = useState(false)
  const [showInstructions, setShowInstructions] = useState(false)

  const [cityStates, setCityStates] = useState(() =>
    createInitialCityStates([...CITIES, ...initialCustomRef.current], initialScope),
  )
  const [stateScope, setStateScope] = useState(initialScope)
  const initialChallengeRef = useRef(null)
  if (initialChallengeRef.current === null) {
    initialChallengeRef.current =
      typeof window !== 'undefined' ? parseChallengeParams(window.location.search) : { cityId: '', gameId: '' }
  }
  const [selectedCityId, setSelectedCityId] = useState(() => {
    const requested = initialChallengeRef.current?.cityId
    const validRequested =
      requested &&
      [...CITIES, ...initialCustomRef.current].some((c) => c.id === requested)
    if (validRequested) return requested
    return initialSessionRef.current?.cityId || 'jaipur'
  })
  const [activeGame, setActiveGame] = useState(() => {
    const reqGame = initialChallengeRef.current?.gameId
    const reqCity = initialChallengeRef.current?.cityId
    const sessCity = initialSessionRef.current?.cityId
    const validRequested =
      reqCity && [...CITIES, ...initialCustomRef.current].some((c) => c.id === reqCity)
    if (reqCity && !validRequested) return 'hub'
    if (reqCity && sessCity && reqCity !== sessCity) return 'hub'
    return reqGame || 'hub'
  })
  const tabListRef = useRef(null)
  const [canScrollTabsRight, setCanScrollTabsRight] = useState(false)

  const [soundEnabled, setSoundEnabled] = useState(() => isSoundEnabled())
  const [streak, setStreak] = useState(0)
  const [missionCounter, setMissionCounter] = useState(0)
  const [dailyState, setDailyState] = useState(() => loadDailyStreak(initialScope))
  const [dailyScope, setDailyScope] = useState(initialScope)
  const [lastRoundInfo, setLastRoundInfo] = useState(null)
  const [isShaking, setIsShaking] = useState(false)
  const [popups, setPopups] = useState([])
  const [confettiBurstId, setConfettiBurstId] = useState(0)
  const [banner, setBanner] = useState(null)
  const vfxIdRef = useRef(0)

  const [player, setPlayer] = useState(null)
  const [leaderboardEntries, setLeaderboardEntries] = useState(() =>
    buildDefaultLeaderboard([...CITIES, ...initialCustomRef.current]),
  )
  const leaderboardEntriesRef = useRef(leaderboardEntries)
  leaderboardEntriesRef.current = leaderboardEntries
  const [userLeaderboard, setUserLeaderboard] = useState({})
  const userLeaderboardRef = useRef(userLeaderboard)
  userLeaderboardRef.current = userLeaderboard
  const [leaderboardMode, setLeaderboardMode] = useState('local')
  const [pendingEvents, setPendingEvents] = useState(() => {
    const loaded = loadPendingEvents(initialScope)
    return initialSessionRef.current?.cityId
      ? loaded.filter((ev) => ev.cityId === initialSessionRef.current.cityId)
      : loaded
  })
  const [pendingScope, setPendingScope] = useState(initialScope)
  const pendingEventsRef = useRef(pendingEvents)
  pendingEventsRef.current = pendingEvents
  const [isSyncing, setIsSyncing] = useState(false)
  const [isSavingCard, setIsSavingCard] = useState(false)
  const isSyncingRef = useRef(false)
  const [syncMessage, setSyncMessage] = useState('')
  const activePlayableCityId = sessionUser?.cityId || selectedCityId
  const lastHurdleSeenRef = useRef('')
  const shakeTimerRef = useRef(null)
  const bannerTimerRef = useRef(null)
  const confettiTimerRef = useRef(null)
  const popupTimersRef = useRef([])

  function buildCityFromSession(session) {
    const fallbackCoords = normalizeCoordinates(
      leaderboardEntriesRef.current[session.cityId]?.coordinates,
    )
    const lat = Number.isFinite(session.cityLat)
      ? session.cityLat
      : fallbackCoords?.[0] ?? 22.5
    const lng = Number.isFinite(session.cityLng)
      ? session.cityLng
      : fallbackCoords?.[1] ?? 79.0
    const built = buildCustomCity({
      name: session.cityName || session.cityId,
      state: session.cityState || 'India',
      nickname: session.cityNickname || 'Swachh City',
      lat,
      lng,
      landmark: session.landmarkName || `${session.cityName} Heritage Square`,
    })
    return {
      ...built,
      id: session.cityId || built.id,
    }
  }

  function switchAccountScope(nextSession, boardEntries = leaderboardEntriesRef.current) {
    const nextScope = nextSession?.uid || 'guest'
    const starterIds = new Set(CITIES.map((c) => c.id))
    let nextCustom = loadCustomCities(nextScope).filter((c) => c && !starterIds.has(c.id))

    if (
      nextSession?.cityId &&
      !starterIds.has(nextSession.cityId) &&
      !nextCustom.some((c) => c.id === nextSession.cityId)
    ) {
      const homeCity = buildCityFromSession(nextSession)
      nextCustom = [...nextCustom, homeCity]
    }

    saveCustomCities(nextCustom, nextScope)
    customCitiesRef.current = nextCustom
    setCustomCities(nextCustom)

    const nextBase = [...CITIES, ...nextCustom].sort((a, b) => a.name.localeCompare(b.name))
    const scopedStates = createInitialCityStates(nextBase, nextScope)
    const hydratedStates = hydrateCityStatesFromLeaderboard(scopedStates, boardEntries)
    setCityStates(hydratedStates)
    setStateScope(nextScope)
    setDailyState(loadDailyStreak(nextScope))
    setDailyScope(nextScope)
    setLastRoundInfo(null)

    setLeaderboardEntries((prev) => ({
      ...buildDefaultLeaderboard(nextCustom),
      ...prev,
    }))
  }

  useEffect(() => {
    initCustomSoundSlots().catch(() => {})
  }, [])

  // Subscribe to leaderboards ONCE on mount (avoids duplicate Firestore reads on login/logout).
  useEffect(() => {
    let active = true
    const unsubscribe = subscribeToLeaderboard(CITIES, (payload) => {
      if (!active) return
      setLeaderboardEntries({
        ...buildDefaultLeaderboard(customCitiesRef.current),
        ...payload.entries,
      })
      setUserLeaderboard(payload.users || {})
      setLeaderboardMode(payload.mode)
    })

    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  // Keep Firebase Auth state & stored session synchronized cleanly (recovers missing localStorage sessions).
  useEffect(() => {
    let active = true
    if (!isFirebaseConfigured) {
      if (!sessionUserRef.current) {
        setPlayer({ uid: 'local-guest', label: 'Guest (Local)', mode: 'local' })
      }
      return undefined
    }

    const unsubAuth = watchAuthState(async (fbUser) => {
      if (!active) return
      if (isAuthTransitionInProgress()) return
      const currentSession = sessionUserRef.current

      if (!fbUser) {
        if (currentSession?.mode === 'firebase') {
          savePendingEvents([], currentSession.uid)
          setPendingEvents([])
          setPendingScope('guest')
          sessionUserRef.current = null
          setSessionUser(null)
          switchAccountScope(null, leaderboardEntriesRef.current)
          await logoutUser()
          if (!active) return
        }
        ensureAnonymousPlayer()
          .then((info) => {
            if (active) setPlayer(info)
          })
          .catch(() => {
            if (active) setPlayer({ uid: 'local-guest', label: 'Guest (Local)', mode: 'local' })
          })
        return
      }

      if (fbUser.isAnonymous) {
        if (currentSession?.mode === 'firebase') {
          clearStoredSession()
          const guestQueue = loadPendingEvents('guest')
          setPendingEvents(guestQueue)
          setPendingScope('guest')
          sessionUserRef.current = null
          setSessionUser(null)
          switchAccountScope(null, leaderboardEntriesRef.current)
        }
        setPlayer({
          uid: fbUser.uid,
          label: `Citizen #${fbUser.uid.slice(0, 6)}`,
          mode: 'firebase',
        })
        return
      }

      // Non-anonymous Firebase user: recover session if localStorage was cleared or mismatched!
      if (
        !currentSession ||
        currentSession.mode !== 'firebase' ||
        currentSession.uid !== fbUser.uid
      ) {
        const res = await recoverSessionFromFirebaseUser(fbUser)
        if (!active) return
        if (res.status === 'ok' && res.session) {
          const recovered = res.session
          const savedUserQueue = loadPendingEvents(recovered.uid).filter(
            (ev) => ev.cityId === recovered.cityId,
          )
          savePendingEvents(savedUserQueue, recovered.uid)
          setPendingEvents(savedUserQueue)
          setPendingScope(recovered.uid)
          sessionUserRef.current = recovered
          setSessionUser(recovered)
          switchAccountScope(recovered, leaderboardEntriesRef.current)
          setSelectedCityId(recovered.cityId)
        } else if (res.status === 'missing-profile') {
          if (currentSession?.uid) savePendingEvents([], currentSession.uid)
          setPendingEvents([])
          setPendingScope('guest')
          sessionUserRef.current = null
          setSessionUser(null)
          switchAccountScope(null, leaderboardEntriesRef.current)
        }
      }
    })

    return () => {
      active = false
      unsubAuth()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Ensure a returning user's custom Home City is recreated if missing on initial mount.
  useEffect(() => {
    if (sessionUser?.cityId && !existingCityIds.has(sessionUser.cityId)) {
      ensureCityCreatedFromSession(sessionUser)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionUser?.cityId, existingCityIds])

  // Auto-hurdles pause inside mini-games AND when browser tab is hidden, capped at 2 below L21.
  useEffect(() => {
    if (activeGame !== 'hub') return undefined
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return
      setCityStates((prev) => {
        const cur = prev[activePlayableCityId]
        const maxHurdles = (cur?.level || 1) <= 20 ? 2 : 3
        if (!cur || (cur.activeHurdles?.length || 0) >= maxHurdles) return prev
        const res = spawnDirtHurdle(cur)
        return { ...prev, [activePlayableCityId]: res.city }
      })
    }, AUTO_HURDLE_INTERVAL_MS)

    return () => clearInterval(timer)
  }, [activePlayableCityId, activeGame])

  // Persist city progress cleanly under the active account scope + persist queued events.
  useEffect(() => {
    if (stateScope !== ownerScope) return
    saveCityStates(cityStates, stateScope)
  }, [cityStates, stateScope, ownerScope])

  useEffect(() => {
    if (pendingScope !== ownerScope) return
    savePendingEvents(pendingEvents, pendingScope)
  }, [pendingEvents, pendingScope, ownerScope])

  useEffect(() => {
    if (dailyScope !== ownerScope) return
    saveDailyStreak(dailyState, dailyScope)
  }, [dailyState, dailyScope, ownerScope])

  useEffect(() => {
    return () => {
      clearTimeout(shakeTimerRef.current)
      clearTimeout(bannerTimerRef.current)
      clearTimeout(confettiTimerRef.current)
      popupTimersRef.current.forEach((t) => clearTimeout(t))
    }
  }, [])

  useEffect(() => {
    setCityStates((prev) => hydrateCityStatesFromLeaderboard(prev, leaderboardEntries))
  }, [leaderboardEntries])

  // Trigger auto-hurdle popup cleanly as a side effect (pure under React StrictMode!).
  useEffect(() => {
    const cur = cityStates[activePlayableCityId]
    const latest = cur?.activeHurdles?.[cur.activeHurdles.length - 1]
    if (!latest || latest.instanceId === lastHurdleSeenRef.current) return
    lastHurdleSeenRef.current = latest.instanceId
    spawnPopup(
      `${latest.icon} Auto Hurdle: ${latest.title} in ${cur.name}!`,
      'bad',
      '24%',
    )
  }, [cityStates, activePlayableCityId])

  const rankedCities = useMemo(
    () => rankLeaderboardEntries(leaderboardEntries),
    [leaderboardEntries],
  )
  const liveCities = allBaseCities.map((city) => cityStates[city.id] || resetCityState(city))
  const selectedCity = cityStates[selectedCityId] || liveCities[0] || null
  const isVisitingOtherCity = Boolean(
    sessionUser && selectedCity && selectedCity.id !== sessionUser.cityId,
  )
  const totalStars = liveCities.reduce((sum, city) => sum + getCityStars(city), 0)
  const maxStars = liveCities.length * 3

  function spawnPopup(text, tone = 'good', top = '32%') {
    const id = ++vfxIdRef.current
    setPopups((prev) => [...prev, { id, text, tone, top }])
    const tid = setTimeout(() => {
      setPopups((prev) => prev.filter((item) => item.id !== id))
      popupTimersRef.current = popupTimersRef.current.filter((t) => t !== tid)
    }, 1500)
    popupTimersRef.current.push(tid)
  }

  function triggerShake() {
    clearTimeout(shakeTimerRef.current)
    setIsShaking(false)
    requestAnimationFrame(() => setIsShaking(true))
    shakeTimerRef.current = setTimeout(() => setIsShaking(false), 360)
  }

  function triggerCelebration(subtitle, title) {
    const id = ++vfxIdRef.current
    clearTimeout(confettiTimerRef.current)
    clearTimeout(bannerTimerRef.current)
    setConfettiBurstId(id)
    setBanner({ id, subtitle, title })
    playDholCelebration()
    confettiTimerRef.current = setTimeout(() => {
      setConfettiBurstId(0)
    }, 1800)
    bannerTimerRef.current = setTimeout(() => {
      setBanner((prev) => (prev?.id === id ? null : prev))
    }, 2600)
  }

  // Ensure a registered/returning user's Home City exists across map, 3D hub, games & leaderboard!
  function ensureCityCreatedFromSession(session) {
    if (!session?.cityId) return
    if (existingCityIds.has(session.cityId)) return

    const newCity = buildCityFromSession(session)
    const scope = session.uid || 'guest'
    const nextCustom = [...customCitiesRef.current, newCity]
    customCitiesRef.current = nextCustom
    setCustomCities(nextCustom)
    saveCustomCities(nextCustom, scope)

    const baseState = resetCityState(newCity)
    const hydratedMap = hydrateCityStatesFromLeaderboard(
      { [newCity.id]: baseState },
      leaderboardEntriesRef.current,
    )
    setCityStates((prev) => ({
      ...prev,
      [newCity.id]: hydratedMap[newCity.id] || baseState,
    }))
    // Spread defaults FIRST so existing authoritative server scores are never overwritten!
    setLeaderboardEntries((prev) => ({
      ...buildDefaultLeaderboard([newCity]),
      ...prev,
    }))
  }

  function queueMission(updatedCity, type, points) {
    // Hard anti-cheat rule: block leaderboard queuing for any city other than Home City!
    if (sessionUser && updatedCity.id !== sessionUser.cityId) return
    setSyncMessage('')
    setPendingEvents((prev) => [...prev, buildMissionEvent(updatedCity, type, points)])
  }

  function applyProgression(afterCity, zoneId, xpAmount, kind, isPerfect = false) {
    const clearedHurdle = (afterCity.activeHurdles || []).find((h) => h.zoneId === zoneId)
    const nextStreak = streak + 1
    setStreak(nextStreak)

    const streakMultiplier = 1 + Math.min(0.5, (nextStreak - 1) * 0.1)
    const bountyXp = clearedHurdle ? 75 : 0
    const totalEarnedXp = Math.round(xpAmount * streakMultiplier) + bountyXp

    const cleanBoost = (isPerfect ? 26 : 18) + (clearedHurdle ? 6 : 0)
    const cleaned = applyZoneCleanup(afterCity, zoneId, cleanBoost)
    const xpResult = addCityXp(cleaned, totalEarnedXp)
    let finalCity = xpResult.city

    const nextCount = missionCounter + 1
    setMissionCounter(nextCount)

    let hurdleSpawned = null
    const maxHurdles = (finalCity.level || 1) <= 20 ? 2 : 3
    if (nextCount % 3 === 0 && !isPerfect && (finalCity.activeHurdles?.length || 0) < maxHurdles) {
      const hRes = spawnDirtHurdle(finalCity)
      finalCity = hRes.city
      hurdleSpawned = hRes.hurdle
    }

    spawnPopup(
      `+${totalEarnedXp} XP${nextStreak >= 2 ? ` · 🔥x${nextStreak}` : ''}`,
      'good',
      '30%',
    )

    if (clearedHurdle) {
      const hurdlePopId = setTimeout(() => {
        spawnPopup(
          `🛡️ Hurdle Cleared! +75 Bounty XP & +100 Pts!`,
          'horn',
          '38%',
        )
        popupTimersRef.current = popupTimersRef.current.filter((t) => t !== hurdlePopId)
      }, 320)
      popupTimersRef.current.push(hurdlePopId)
    }

    if (xpResult.leveledUp) {
      triggerCelebration(
        `LEVEL UP! ${finalCity.name.toUpperCase()}`,
        `Reached Level ${xpResult.newLevel}/${MAX_CITY_LEVEL}! ${getRandomDesiQuip(kind)}`,
      )
    } else if (isPerfect) {
      triggerCelebration('VICTORY!', getRandomDesiQuip(kind))
    } else {
      playSuccess(nextStreak)
      spawnPopup(getRandomDesiQuip(kind), 'good', '44%')
    }

    if (hurdleSpawned) {
      const spawnPopId = setTimeout(() => {
        spawnPopup(
          `${hurdleSpawned.icon} ${hurdleSpawned.title} (-${hurdleSpawned.dropAmount}%)`,
          'bad',
          '52%',
        )
        popupTimersRef.current = popupTimersRef.current.filter((t) => t !== spawnPopId)
      }, 750)
      popupTimersRef.current.push(spawnPopId)
    }

    return {
      finalCity,
      bonusPoints: clearedHurdle ? 100 : 0,
      totalEarnedXp,
      nextStreak,
      clearedHurdle: Boolean(clearedHurdle),
      leveledUp: xpResult.leveledUp,
      newLevel: xpResult.newLevel,
    }
  }

  function handleAuthSuccess(session) {
    const guestEvents = !sessionUserRef.current
      ? pendingEventsRef.current
      : loadPendingEvents('guest')
    const matchingGuestEvents = guestEvents.filter((ev) => ev.cityId === session.cityId)
    const discardedCount = guestEvents.length - matchingGuestEvents.length

    savePendingEvents([], 'guest')
    const existingUserQueue = loadPendingEvents(session.uid).filter(
      (ev) => ev.cityId === session.cityId,
    )
    const mergedMap = new Map()
    for (const ev of [...existingUserQueue, ...matchingGuestEvents]) {
      mergedMap.set(ev.id, ev)
    }
    const mergedQueue = Array.from(mergedMap.values())
    savePendingEvents(mergedQueue, session.uid)
    setPendingEvents(mergedQueue)
    setPendingScope(session.uid)

    switchAccountScope(session, leaderboardEntriesRef.current)
    sessionUserRef.current = session
    setSessionUser(session)
    setShowAuthModal(false)
    setSelectedCityId(session.cityId)
    setActiveGame('hub')
    playDholCelebration()
    spawnPopup(
      discardedCount > 0
        ? `Welcome @${session.userId}! (${discardedCount} non-home guest game${discardedCount === 1 ? '' : 's'} cleared)`
        : `Welcome @${session.userId} · ${session.cityName} Ready! 🏙️`,
      'good',
      '26%',
    )
  }

  async function handleLogout() {
    // Preserve departing user's scoped queue on disk and restore guest queue cleanly!
    const guestQueue = loadPendingEvents('guest')
    setPendingEvents(guestQueue)
    setPendingScope('guest')
    sessionUserRef.current = null
    setSessionUser(null)
    setSyncMessage('')
    setActiveGame('hub')
    switchAccountScope(null, leaderboardEntriesRef.current)
    setSelectedCityId('jaipur')
    await logoutUser()
    playClick()
    spawnPopup('Logged out safely!', 'horn', '26%')
  }

  function handleSelectGameTab(modeId) {
    playClick()
    if (isVisitingOtherCity && modeId !== 'hub') {
      spawnPopup(`View-only! Switch to ${sessionUser.cityName} to play.`, 'bad', '28%')
      return
    }
    setLastRoundInfo(null)
    setActiveGame(modeId)
  }

  function handleEnterZone(zone) {
    playClick()
    if (isVisitingOtherCity) {
      spawnPopup(`View-only! You represent ${sessionUser.cityName}.`, 'bad', '28%')
      return
    }
    setLastRoundInfo(null)
    setActiveGame(zone.targetTab)
  }

  function finishGame(cityId, zoneId, missionType, quipKind, xp, points, isPerfect, updater) {
    // Hard anti-cheat rule: registered users can ONLY score & update their own Home City!
    if (sessionUser && cityId !== sessionUser.cityId) {
      playFail()
      spawnPopup(`Blocked: You can only play for ${sessionUser.cityName}!`, 'bad', '28%')
      return
    }
    const cur = cityStates[cityId]
    if (!cur) return

    const updated = updater(cur)

    // Fairness guard: zero-score / failed runs earn ZERO XP, ZERO stars, ZERO cleanliness & do not queue!
    if (xp <= 0 || points <= 0) {
      setStreak(0)
      playFail()
      triggerShake()
      setCityStates((prev) => ({ ...prev, [cityId]: updated }))
      setLastRoundInfo({
        gameId: activeGame,
        xpEarned: 0,
        streak: 0,
        hurdleCleared: false,
        leveledUp: false,
        bonusXp: 0,
      })
      spawnPopup('No score yet — try again! 0 XP', 'bad', '34%')
      return
    }

    const prog = applyProgression(updated, zoneId, xp, quipKind, isPerfect)
    let finalCity = prog.finalCity
    const dailyRes = recordDailyMissionProgress(dailyState, {
      missionType,
      isPerfect,
      clearedHurdle: prog.clearedHurdle,
    })
    setDailyState(dailyRes.state)

    const bonusXpRes =
      dailyRes.bonusXpAwarded > 0 ? addCityXp(finalCity, dailyRes.bonusXpAwarded) : null
    if (bonusXpRes) {
      finalCity = bonusXpRes.city
      if (prog.leveledUp || isPerfect) {
        spawnPopup(
          `🔥 Daily Checklist +${dailyRes.bonusXpAwarded} Bonus XP! (${dailyRes.state.streakDays}d Streak)`,
          'horn',
          '22%',
        )
      } else {
        triggerCelebration(
          `🔥 DAILY CHECKLIST COMPLETE! (${dailyRes.state.streakDays}d Streak)`,
          `+${dailyRes.bonusXpAwarded} Bonus XP for ${finalCity.name}!`,
        )
      }
    }

    const leveledUpNow = prog.leveledUp || Boolean(bonusXpRes?.leveledUp)
    setCityStates((prev) => ({ ...prev, [cityId]: finalCity }))
    setLastRoundInfo({
      gameId: activeGame,
      xpEarned: prog.totalEarnedXp + dailyRes.bonusXpAwarded,
      streak: prog.nextStreak,
      hurdleCleared: prog.clearedHurdle,
      leveledUp: leveledUpNow,
      bonusXp: dailyRes.bonusXpAwarded,
    })
    queueMission(finalCity, missionType, points + prog.bonusPoints)
  }

  const handleKaleshComplete = (cityId, result) => {
    const earned =
      result.wonRace || result.score > 0 || result.bagsCollected > 0 || result.challansLanded > 0
    return finishGame(
      cityId,
      'bazaar',
      'swachh-kalesh',
      'kachra',
      earned ? (result.wonRace ? 180 : 90) + result.bagsCollected * 15 + result.challansLanded * 35 : 0,
      earned ? Math.max(25, result.score) : 0,
      result.wonRace,
      (cur) => applyKaleshRaceResult(cur, result),
    )
  }

  const handleTrafficComplete = (cityId, result) => {
    const earned = result.score > 0 || result.challans > 0 || (result.reachedGoal && result.violations === 0)
    return finishGame(
      cityId,
      'traffic',
      'traffic-patrol',
      'traffic',
      earned ? 80 + result.challans * 30 + (result.reachedGoal ? 60 : 0) : 0,
      earned ? Math.max(25, result.score) : 0,
      result.violations === 0 && result.reachedGoal,
      (cur) => applyTrafficPatrolResult(cur, result),
    )
  }

  const handleDefenseComplete = (cityId, result) => {
    const earned = result.won || result.blasted > 0 || result.score > 0
    return finishGame(
      cityId,
      'landmark',
      'landmark',
      'landmark',
      earned ? (result.won ? 160 : 40) + result.blasted * 12 : 0,
      earned ? Math.max(25, result.score) : 0,
      result.won,
      (cur) => applyLandmarkDefenseResult(cur, result),
    )
  }

  const handleKachraComplete = (cityId, result) => {
    const scoreVal = result.score === undefined ? result.correctCount * 60 : result.score
    const earned = result.correctCount > 0 && scoreVal > 0
    return finishGame(
      cityId,
      'colony',
      'kachra-gaadi',
      'kachra',
      earned ? 70 + result.correctCount * 30 : 0,
      earned ? Math.max(30, scoreVal) : 0,
      earned && result.correctCount === result.totalItems,
      (cur) => applyKachraGaadiResult(cur, result),
    )
  }

  const handleNalaComplete = (cityId, result) => {
    const earned = result.clearedCount > 0
    return finishGame(
      cityId,
      'nala',
      'nala-blitz',
      'nala',
      earned ? 75 + result.clearedCount * 40 : 0,
      earned ? result.clearedCount * 75 + result.blasts * 5 : 0,
      result.clearedCount === result.totalDrains,
      (cur) => applyNalaBlitzResult(cur, result),
    )
  }

  const handleCivicComplete = (cityId, result) => {
    const earned = result.correctCount > 0
    return finishGame(
      cityId,
      'ward',
      'civic-quiz',
      'dilemma',
      earned ? 60 + result.correctCount * 30 : 0,
      earned ? Math.max(40, result.score || result.correctCount * 100) : 0,
      result.correctCount === result.total,
      (cur) => applyCivicRapidFireResult(cur, result),
    )
  }

  function handleQuestMiss(message) {
    setStreak(0)
    triggerShake()
    spawnPopup(message || 'Oops! Try again!', 'bad', '36%')
  }

  function handleToggleSound() {
    const next = !soundEnabled
    setSoundEnabled(next)
    persistSoundEnabled(next)
    if (next) {
      playClick()
      spawnPopup('Sound ON 🔊', 'horn', '24%')
    }
  }

  function handleSelectCity(cityId) {
    playClick()
    // If clicking a remote player's custom city from the national leaderboard, materialize a view entry!
    if (!existingCityIds.has(cityId) && leaderboardEntries[cityId]) {
      const boardEntry = leaderboardEntries[cityId]
      const catalogMatch = POPULAR_INDIAN_CITIES.find(
        (c) => c.name.toLowerCase() === (boardEntry.name || '').toLowerCase(),
      )
      const boardCoords = normalizeCoordinates(boardEntry.coordinates)
      const builtPreview = buildCustomCity({
        name: boardEntry.name || cityId,
        state: boardEntry.state || catalogMatch?.state || 'India',
        nickname: catalogMatch?.nickname || 'Swachh City',
        lat: boardCoords ? boardCoords[0] : (catalogMatch?.lat ?? 22.5),
        lng: boardCoords ? boardCoords[1] : (catalogMatch?.lng ?? 79.0),
        landmark: catalogMatch?.landmark || `${boardEntry.name || cityId} Heritage Square`,
      })
      const previewCity = {
        ...builtPreview,
        id: cityId,
      }
      const basePreview = resetCityState(previewCity)
      const targetLevel = Math.max(basePreview.level || 1, boardEntry.level || 1)
      const hydratedPreview = {
        ...basePreview,
        level: targetLevel,
        totalXp: Math.max(basePreview.totalXp || 0, getCumulativeXpForLevel(targetLevel)),
        stats: {
          ...basePreview.stats,
          cleanlinessScore: boardEntry.cleanlinessScore ?? basePreview.stats.cleanlinessScore,
        },
      }
      setCustomCities((prev) => (prev.some((c) => c.id === hydratedPreview.id) ? prev : [...prev, previewCity]))
      setCityStates((prev) => ({
        ...prev,
        [hydratedPreview.id]: prev[hydratedPreview.id] || hydratedPreview,
      }))
    }
    setSelectedCityId(cityId)
    // If inspecting another city while logged in, switch to read-only 3D City Hub view!
    if (sessionUser && cityId !== sessionUser.cityId) {
      setActiveGame('hub')
    }
  }

  function buildShareText() {
    const prog = getLevelProgressFromXp(selectedCity?.totalXp || 0)
    return buildCityShareText({
      cityId: selectedCity?.id || 'jaipur',
      cityName: sanitizeText(selectedCity?.name || 'India', 32),
      level: Math.max(selectedCity?.level || 1, prog.level),
      maxLevel: MAX_CITY_LEVEL,
      cleanlinessScore: selectedCity?.stats?.cleanlinessScore ?? 0,
      userId: sessionUser?.userId || '',
      rankedCities,
    })
  }

  function getShareUrl() {
    return buildChallengeUrl(
      window.location.origin,
      selectedCity?.id || 'jaipur',
      activeGame,
    )
  }

  function handleShareWhatsApp() {
    playClick()
    const shareUrl = getShareUrl()
    window.open(
      `https://wa.me/?text=${encodeURIComponent(`${buildShareText()} ${shareUrl}`)}`,
      '_blank',
      'noopener,noreferrer',
    )
  }

  function handleShareX() {
    playClick()
    const shareUrl = getShareUrl()
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(buildShareText())}&url=${encodeURIComponent(shareUrl)}`,
      '_blank',
      'noopener,noreferrer',
    )
  }

  async function handleCopyShare() {
    playClick()
    const shareUrl = getShareUrl()
    const text = `${buildShareText()} ${shareUrl}`
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(text)
      spawnPopup('Share link copied! 📋', 'horn', '26%')
    } catch {
      spawnPopup('Copy blocked — use WhatsApp or Share X!', 'bad', '26%')
    }
  }

  async function handleSaveScorecardPng() {
    if (!selectedCity || isSavingCard) return
    playClick()
    setIsSavingCard(true)
    try {
      const { buildScorecardModel, shareOrDownloadScorecardPng } = await import(
        './utils/scorecardCanvas'
      )
      const prog = getLevelProgressFromXp(selectedCity.totalXp || 0)
      const model = buildScorecardModel({
        city: selectedCity,
        rankedCities,
        level: Math.max(selectedCity.level || 1, prog.level),
        maxLevel: MAX_CITY_LEVEL,
        tierLabel: prog.tier.label,
        stars: getCityStars(selectedCity),
        streakDays: displayDaily.streakDays || 0,
        userId: sessionUser?.userId || '',
        shareOrigin: window.location.origin,
      })
      const outcome = await shareOrDownloadScorecardPng(model)
      if (outcome === 'shared') {
        spawnPopup('Scorecard shared! 📸', 'good', '26%')
      } else if (outcome === 'downloaded') {
        spawnPopup('PNG Scorecard saved! 📸', 'good', '26%')
      }
    } catch {
      spawnPopup('Could not generate PNG card right now.', 'bad', '26%')
    } finally {
      setIsSavingCard(false)
    }
  }

  async function handleSyncBatch() {
    const eventsSnapshot = pendingEventsRef.current
    if (!eventsSnapshot.length || isSyncingRef.current) return
    const activeSession = sessionUserRef.current
    if (isFirebaseConfigured && (!activeSession || activeSession.mode !== 'firebase')) {
      playClick()
      setShowAuthModal(true)
      return
    }

    const startingUid = activeSession?.uid || null
    const eligibleEvents = activeSession?.cityId
      ? eventsSnapshot.filter((ev) => ev.cityId === activeSession.cityId)
      : eventsSnapshot
    const chunks = chunkMissionEvents(eligibleEvents, 25, 14000)
    const droppedIds = new Set(
      eventsSnapshot
        .filter((ev) => {
          const pts = Number(ev?.points)
          const wrongCity = activeSession?.cityId && ev.cityId !== activeSession.cityId
          return wrongCity || !Number.isFinite(pts) || Math.round(pts) <= 0
        })
        .map((ev) => ev.id),
    )

    if (!chunks.length) {
      setPendingEvents((prev) => prev.filter((ev) => !droppedIds.has(ev.id)))
      return
    }

    isSyncingRef.current = true
    setIsSyncing(true)
    setSyncMessage('')

    let runningEntries = leaderboardEntriesRef.current
    let runningUsers = userLeaderboardRef.current
    let totalSynced = 0
    let lastMode = leaderboardMode

    try {
      for (const chunk of chunks) {
        const result = await flushMissionBatch({
          uid: activeSession?.uid || player?.uid,
          sessionUser: activeSession,
          pendingEvents: chunk,
          cities: allBaseCities,
          currentEntries: runningEntries,
          currentUsers: runningUsers,
        })
        if ((sessionUserRef.current?.uid || null) !== startingUid) {
          return
        }
        runningEntries = result.entries
        runningUsers = result.users
        totalSynced += result.syncedCount
        lastMode = result.mode

        const syncedIds = new Set(chunk.map((e) => e.id))
        setLeaderboardEntries(runningEntries)
        setUserLeaderboard(runningUsers)
        setPendingEvents((prev) =>
          prev.filter((ev) => !syncedIds.has(ev.id) && !droppedIds.has(ev.id)),
        )
      }

      if ((sessionUserRef.current?.uid || null) !== startingUid) {
        return
      }
      playSuccess(streak + 1)
      setSyncMessage(
        `Synced ${totalSynced} game${totalSynced === 1 ? '' : 's'} to City & Citizen rankings${lastMode === 'firebase' ? ' (Firebase)!' : ' (local preview).'}`,
      )
    } catch (err) {
      if ((sessionUserRef.current?.uid || null) !== startingUid) {
        return
      }
      playFail()
      triggerShake()
      setSyncMessage(
        totalSynced > 0
          ? `Synced ${totalSynced} games; remaining games stayed queued (${err?.message || 'network retry needed'}).`
          : err?.message || 'Could not sync right now — your scores remain queued safely.',
      )
    } finally {
      isSyncingRef.current = false
      setIsSyncing(false)
    }
  }

  function handleResetLocalBoard() {
    playClick()
    clearSavedCityStates(ownerScope)
    savePendingEvents([], ownerScope)
    const emptyDaily = createEmptyDailyState()
    saveDailyStreak(emptyDaily, ownerScope)
    setDailyState(emptyDaily)
    const reset = resetLocalLeaderboard(allBaseCities)
    setLeaderboardEntries(reset.entries)
    setUserLeaderboard(reset.users)
    setCityStates(createInitialCityStates(allBaseCities, ownerScope))
    setStreak(0)
    setMissionCounter(0)
    setLastRoundInfo(null)
    setPendingEvents([])
    setSyncMessage('Local City & User leaderboards reset.')
  }

  const displayDaily =
    dailyState.dateKey === getLocalDateKey() ? dailyState : loadDailyStreak(ownerScope)
  const dailyChecklist = getDailyChecklistStatus(displayDaily)
  const activeHurdleZoneIds = new Set(
    (selectedCity?.activeHurdles || []).map((h) => h.zoneId),
  )
  const activeHurdleCount = activeHurdleZoneIds.size

  useEffect(() => {
    const list = tabListRef.current
    if (!list) return undefined
    const updateScrollCue = () => {
      setCanScrollTabsRight(list.scrollLeft + list.clientWidth < list.scrollWidth - 4)
    }
    const activeTab = list.querySelector('[aria-selected="true"]')
    if (activeTab) {
      const listRect = list.getBoundingClientRect()
      const tabRect = activeTab.getBoundingClientRect()
      const delta = tabRect.left - listRect.left - (listRect.width - tabRect.width) / 2
      list.scrollTo({ left: Math.max(0, list.scrollLeft + delta), behavior: 'smooth' })
    }
    updateScrollCue()
    const cueTimer = setTimeout(updateScrollCue, 280)
    list.addEventListener('scroll', updateScrollCue, { passive: true })
    window.addEventListener('resize', updateScrollCue)
    return () => {
      clearTimeout(cueTimer)
      list.removeEventListener('scroll', updateScrollCue)
      window.removeEventListener('resize', updateScrollCue)
    }
  }, [activeGame, selectedCityId, isVisitingOtherCity, activeHurdleCount])

  return (
    <div className="min-h-screen bg-cream flex flex-col">
      <GameVfxOverlay popups={popups} confettiBurstId={confettiBurstId} banner={banner} />

      {showAuthModal && (
        <Suspense fallback={null}>
          <AuthModal
            cities={allBaseCities}
            defaultCityId={selectedCity?.id}
            pendingEvents={pendingEvents}
            onClose={() => setShowAuthModal(false)}
            onAuthSuccess={handleAuthSuccess}
          />
        </Suspense>
      )}

      {showSoundboard && (
        <Suspense fallback={null}>
          <SoundboardModal
            soundEnabled={soundEnabled}
            onToggleSound={handleToggleSound}
            onClose={() => setShowSoundboard(false)}
          />
        </Suspense>
      )}

      <GameHudBar
        totalStars={totalStars}
        maxStars={maxStars}
        selectedCity={selectedCity}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onOpenSoundboard={() => {
          playClick()
          setShowSoundboard(true)
        }}
        sessionUser={sessionUser}
        onOpenAuth={() => setShowAuthModal(true)}
        onLogout={handleLogout}
        pendingCount={pendingEvents.length}
        isSyncing={isSyncing}
        onQuickSync={handleSyncBatch}
        needsAuthForSync={isFirebaseConfigured && (!sessionUser || sessionUser.mode !== 'firebase')}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-3 sm:px-6 pt-3 sm:pt-4 pb-8 flex flex-col gap-5">
        {/* ONE UNIFIED MULTI-GAME ARCADE WINDOW (city search now lives inside Register!) */}
        {selectedCity && (
          <section className={`overflow-hidden rounded-3xl border-[3px] border-ink bg-white shadow-[6px_6px_0_#1F2A24] ${isShaking ? 'sbq-shake' : ''}`}>
            <div className="flex items-center justify-between gap-2 border-b-[3px] border-ink bg-ink px-3 py-2">
              <div className="relative flex min-w-0 flex-1 items-center">
                <div
                  ref={tabListRef}
                  role="tablist"
                  aria-label="Arcade Game Modes"
                  className="sbq-no-scrollbar flex min-w-0 flex-1 flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 pr-6"
                >
                  {ARCADE_MODES.map((mode) => {
                    const isActive = activeGame === mode.id
                    const isLocked = isVisitingOtherCity && mode.id !== 'hub'
                    const hasHurdle = !isLocked && mode.zoneId && activeHurdleZoneIds.has(mode.zoneId)
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-disabled={isLocked}
                        onClick={() => handleSelectGameTab(mode.id)}
                        className={`relative shrink-0 whitespace-nowrap rounded-xl border-2 px-2.5 py-1.5 text-[11px] font-black transition-all ${
                          isLocked
                            ? 'cursor-not-allowed border-white/10 bg-white/5 text-cream/40'
                            : isActive
                              ? 'cursor-pointer border-saffron bg-saffron text-ink shadow-[2px_2px_0_#fff]'
                              : hasHurdle
                                ? 'cursor-pointer border-red-400 bg-red-600/25 text-cream hover:bg-red-600/40'
                                : 'cursor-pointer border-white/15 bg-white/10 text-cream hover:bg-white/20'
                        }`}
                        title={
                          isLocked
                            ? `Switch to ${sessionUser.cityName} to play`
                            : hasHurdle
                              ? `${mode.label} — Active Dirt Hurdle (+75 Bounty XP)!`
                              : mode.label
                        }
                      >
                        {isLocked ? '🔒 ' : `${mode.icon} `}
                        {mode.label}
                        {hasHurdle && (
                          <span
                            className="ml-1 inline-block h-2 w-2 rounded-full bg-red-400 animate-ping"
                            aria-label="Active hurdle"
                          />
                        )}
                      </button>
                    )
                  })}
                </div>
                {canScrollTabsRight && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-0 top-0 bottom-0 flex w-7 items-center justify-end bg-gradient-to-l from-ink via-ink/85 to-transparent pr-1 text-xs font-black text-saffron md:hidden"
                  >
                    ›
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowInstructions((v) => !v)}
                className="shrink-0 whitespace-nowrap cursor-pointer rounded-xl border-2 border-amber-300 bg-amber-300/20 px-2.5 py-1.5 text-[11px] font-black text-amber-200 hover:bg-amber-300/30"
              >
                {showInstructions ? 'Hide Help' : '❓ Help'}
              </button>
            </div>

            {/* Strict One-City Read-Only Visitor Banner */}
            {isVisitingOtherCity && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-ink bg-amber-200 px-4 py-2.5 text-xs font-black text-ink">
                <span>
                  👀 Visiting <strong>{selectedCity.name}</strong> (View Only) — You represent{' '}
                  <strong className="text-emerald-india">{sessionUser.cityName}</strong>! You
                  can inspect other cities, but can only play &amp; rank for your own city.
                </span>
                <button
                  type="button"
                  onClick={() => handleSelectCity(sessionUser.cityId)}
                  className="shrink-0 cursor-pointer rounded-lg border-2 border-ink bg-emerald-india px-3 py-1 text-[11px] font-black text-white shadow-[2px_2px_0_#111]"
                >
                  Back to {sessionUser.cityName} →
                </button>
              </div>
            )}

            {showInstructions && (
              <GameInstructions
                activeGame={activeGame}
                onClose={() => setShowInstructions(false)}
              />
            )}

            <div key={`${selectedCity.id}-${activeGame}`}>
              <Suspense fallback={<GameLoader />}>
                {activeGame === 'hub' && (
                  <CityHub3D city={selectedCity} onEnterZone={handleEnterZone} />
                )}
                {!isVisitingOtherCity && activeGame === 'kalesh' && (
                  <SwachhKaleshGame
                    city={selectedCity}
                    scope={ownerScope}
                    onComplete={handleKaleshComplete}
                    onReturnHub={() => handleSelectGameTab('hub')}
                    lastRoundInfo={lastRoundInfo}
                  />
                )}
                {!isVisitingOtherCity && activeGame === 'traffic' && (
                  <TrafficPatrolGame
                    city={selectedCity}
                    onComplete={handleTrafficComplete}
                    onReturnHub={() => handleSelectGameTab('hub')}
                    lastRoundInfo={lastRoundInfo}
                  />
                )}
                {!isVisitingOtherCity && activeGame === 'landmark' && (
                  <LandmarkDefenseGame
                    city={selectedCity}
                    onComplete={handleDefenseComplete}
                    onReturnHub={() => handleSelectGameTab('hub')}
                    lastRoundInfo={lastRoundInfo}
                  />
                )}
                {!isVisitingOtherCity && activeGame === 'kachra' && (
                  <KachraGaadiQuest
                    city={selectedCity}
                    scope={ownerScope}
                    onComplete={handleKachraComplete}
                    onMiss={handleQuestMiss}
                    onReturnHub={() => handleSelectGameTab('hub')}
                    lastRoundInfo={lastRoundInfo}
                  />
                )}
                {!isVisitingOtherCity && activeGame === 'nala' && (
                  <NalaBlitzQuest
                    city={selectedCity}
                    onComplete={handleNalaComplete}
                    onReturnHub={() => handleSelectGameTab('hub')}
                    lastRoundInfo={lastRoundInfo}
                  />
                )}
                {!isVisitingOtherCity && activeGame === 'dilemma' && (
                  <DilemmaCard
                    city={selectedCity}
                    scope={ownerScope}
                    onChoose={handleCivicComplete}
                    onReturnHub={() => handleSelectGameTab('hub')}
                    lastRoundInfo={lastRoundInfo}
                  />
                )}
              </Suspense>
            </div>

            {/* Daily Swachh Streak & 3-Goal Checklist Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-ink/15 bg-amber-50/90 px-4 py-1.5 text-[11px] font-bold text-ink">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-md border border-ink/25 bg-saffron/30 px-2 py-0.5 font-black text-ink">
                  🔥 {displayDaily.streakDays || 0}d Streak
                </span>
                {dailyChecklist.goals.map((g) => (
                  <span
                    key={g.id}
                    className={`rounded-md border px-2 py-0.5 text-[10px] font-black ${
                      g.done
                        ? 'border-emerald-india bg-emerald-100 text-emerald-india'
                        : 'border-ink/20 bg-white text-ink/75'
                    }`}
                  >
                    {g.done ? '✓' : '○'} {g.label} ({g.progress})
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {!isVisitingOtherCity && (() => {
                  const otherHurdleMode = ARCADE_MODES.find(
                    (m) => m.id !== activeGame && m.zoneId && activeHurdleZoneIds.has(m.zoneId),
                  )
                  const currentHurdleMode = ARCADE_MODES.find(
                    (m) => m.id === activeGame && m.zoneId && activeHurdleZoneIds.has(m.zoneId),
                  )
                  const fallbackModes = ARCADE_MODES.filter(
                    (m) => m.id !== 'hub' && m.id !== activeGame,
                  )
                  const targetMode = otherHurdleMode || fallbackModes[0]
                  if (currentHurdleMode && !otherHurdleMode) {
                    return (
                      <span className="rounded-lg border-2 border-red-700 bg-red-100 px-2.5 py-0.5 text-[10px] font-black text-red-700">
                        ⚡ Active Hurdle Here (+75 XP)
                      </span>
                    )
                  }
                  if (!targetMode) return null
                  return (
                    <button
                      type="button"
                      onClick={() => handleSelectGameTab(targetMode.id)}
                      className={`sbq-btn-juice cursor-pointer rounded-lg border-2 border-ink px-2.5 py-0.5 text-[10px] font-black shadow-[2px_2px_0_#111] ${
                        otherHurdleMode
                          ? 'bg-red-600 text-white'
                          : 'bg-saffron text-ink'
                      }`}
                    >
                      {otherHurdleMode
                        ? `⚡ Clear Hurdle (+75 XP): ${targetMode.label} →`
                        : `⚡ Quick Play: ${targetMode.label} →`}
                    </button>
                  )
                })()}
                <span className="text-[10px] font-black text-emerald-india">
                  {displayDaily.bonusClaimedToday ? '🎁 +150 Daily Bonus Claimed!' : '🎁 Complete all 3 for +150 XP!'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t-[3px] border-ink bg-cream px-4 py-2">
              <div className="flex flex-wrap items-center gap-2 text-xs font-black text-ink">
                <span className="rounded-md bg-emerald-india px-2 py-0.5 text-white uppercase">
                  {selectedCity.name}
                </span>
                <span>L{selectedCity.level || 1}/{MAX_CITY_LEVEL}</span>
                <span className="text-emerald-india">
                  {selectedCity.stats.cleanlinessScore}% Clean
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleShareWhatsApp}
                  className="cursor-pointer rounded-lg border-2 border-ink bg-emerald-500 px-2.5 py-1 text-[11px] font-black text-white shadow-[2px_2px_0_#111]"
                >
                  WhatsApp
                </button>
                <button
                  type="button"
                  onClick={handleShareX}
                  className="cursor-pointer rounded-lg border-2 border-ink bg-ink px-2.5 py-1 text-[11px] font-black text-white shadow-[2px_2px_0_#111]"
                >
                  Share X
                </button>
                <button
                  type="button"
                  onClick={handleCopyShare}
                  className="cursor-pointer rounded-lg border-2 border-ink bg-white px-2.5 py-1 text-[11px] font-black text-ink shadow-[2px_2px_0_#111]"
                >
                  Copy Score
                </button>
                <button
                  type="button"
                  disabled={isSavingCard}
                  onClick={handleSaveScorecardPng}
                  className="cursor-pointer rounded-lg border-2 border-ink bg-saffron px-2.5 py-1 text-[11px] font-black text-ink shadow-[2px_2px_0_#111] disabled:cursor-wait disabled:opacity-65"
                >
                  {isSavingCard ? 'Saving...' : '📸 Save PNG'}
                </button>
              </div>
            </div>
          </section>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          <div className="lg:col-span-2">
            <Suspense fallback={<GameLoader label="Loading India Map..." />}>
              <IndiaMap
                cities={liveCities}
                selectedCityId={selectedCity?.id}
                onSelectCity={handleSelectCity}
              />
            </Suspense>
          </div>
          <div className="lg:col-span-1">
            <CityStatsPanel
              cities={liveCities}
              selectedCity={selectedCity}
              onSelectCity={handleSelectCity}
            />
          </div>
        </div>

        <Suspense
          fallback={
            <div className="flex h-40 w-full items-center justify-center rounded-3xl border-[3px] border-ink bg-white text-xs font-black text-emerald-india shadow-[5px_5px_0_#1F2A24]">
              Loading Rankings...
            </div>
          }
        >
          <LeaderboardPanel
            entries={leaderboardEntries}
            users={userLeaderboard}
            liveCities={liveCities}
            selectedCityId={selectedCity?.id}
            onSelectCity={handleSelectCity}
            sessionUser={sessionUser}
            onOpenAuth={() => setShowAuthModal(true)}
            mode={leaderboardMode}
            pendingCount={pendingEvents.length}
            isSyncing={isSyncing}
            syncMessage={syncMessage}
            onSyncBatch={handleSyncBatch}
            onResetLocal={handleResetLocalBoard}
          />
        </Suspense>
      </main>

      <footer className="py-4 text-center text-xs text-ink/60 border-t border-cream-warm">
        Swachh Bharat Quest · Built with React, Three.js, Canvas, Leaflet, Web Audio &amp; Firebase
      </footer>
    </div>
  )
}

export default App
