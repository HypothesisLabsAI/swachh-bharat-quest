import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { CITIES } from './data/cities'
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
  getCumulativeXpForLevel,
  getLevelProgressFromXp,
  spawnDirtHurdle,
} from './engine/progressionEngine'
import { getStoredSession, logoutUser, sanitizeText } from './services/authService'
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
  flushMissionBatch,
  rankLeaderboardEntries,
  resetLocalLeaderboard,
  subscribeToLeaderboard,
} from './services/leaderboardService'
import {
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
import AuthModal from './components/AuthModal'
import CityStatsPanel from './components/CityStatsPanel'
import LeaderboardPanel from './components/LeaderboardPanel'

const CityHub3D = lazy(() => import('./components/CityHub3D'))
const SwachhKaleshGame = lazy(() => import('./components/SwachhKaleshGame'))
const TrafficPatrolGame = lazy(() => import('./components/TrafficPatrolGame'))
const LandmarkDefenseGame = lazy(() => import('./components/LandmarkDefenseGame'))
const KachraGaadiQuest = lazy(() => import('./components/KachraGaadiQuest'))
const NalaBlitzQuest = lazy(() => import('./components/NalaBlitzQuest'))
const DilemmaCard = lazy(() => import('./components/DilemmaCard'))
const IndiaMap = lazy(() => import('./components/IndiaMap'))

const ARCADE_MODES = [
  { id: 'hub', icon: '🏙️', label: 'Mera Shehar 3D' },
  { id: 'kalesh', icon: '🏎️', label: 'Galli Race 3D' },
  { id: 'traffic', icon: '🚦', label: 'Batti Tod Mat' },
  { id: 'landmark', icon: '🩴', label: 'Chappal & Challan' },
  { id: 'kachra', icon: '🚛', label: 'Gaadiwala Aaya!' },
  { id: 'nala', icon: '🌊', label: 'Nala Safai Rush' },
  { id: 'dilemma', icon: '🎤', label: 'Swachh Tamasha' },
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
  return {
    cityId: updatedCity.id,
    cityName: updatedCity.name,
    cityState: updatedCity.state,
    type,
    points: Math.max(0, Math.round(points || 0)),
    cleanlinessScore: updatedCity.stats.cleanlinessScore,
    level: updatedCity.level || prog.level,
    levelLabel: prog.tier.label,
    timestamp: Date.now(),
  }
}

function App() {
  const initialCustomRef = useRef(null)
  if (initialCustomRef.current === null) {
    initialCustomRef.current = loadCustomCities()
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

  const [sessionUser, setSessionUser] = useState(() => getStoredSession())
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [showInstructions, setShowInstructions] = useState(false)

  const [cityStates, setCityStates] = useState(() =>
    createInitialCityStates([...CITIES, ...initialCustomRef.current]),
  )
  const [selectedCityId, setSelectedCityId] = useState(
    () => getStoredSession()?.cityId || 'jaipur',
  )
  const [activeGame, setActiveGame] = useState('hub')

  const [soundEnabled, setSoundEnabled] = useState(() => isSoundEnabled())
  const [streak, setStreak] = useState(0)
  const [missionCounter, setMissionCounter] = useState(0)
  const [isShaking, setIsShaking] = useState(false)
  const [popups, setPopups] = useState([])
  const [confettiBurstId, setConfettiBurstId] = useState(0)
  const [banner, setBanner] = useState(null)
  const vfxIdRef = useRef(0)

  const [player, setPlayer] = useState(null)
  const [leaderboardEntries, setLeaderboardEntries] = useState(() =>
    buildDefaultLeaderboard([...CITIES, ...initialCustomRef.current]),
  )
  const [userLeaderboard, setUserLeaderboard] = useState({})
  const [leaderboardMode, setLeaderboardMode] = useState('local')
  const [pendingEvents, setPendingEvents] = useState([])
  const [isSyncing, setIsSyncing] = useState(false)
  const [syncMessage, setSyncMessage] = useState('')
  const activePlayableCityId = sessionUser?.cityId || selectedCityId
  const lastHurdleSeenRef = useRef('')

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

  // Keep Firebase Auth state & stored session synchronized cleanly (prevents stale/expired sessions).
  useEffect(() => {
    let active = true
    if (!isFirebaseConfigured) {
      if (!sessionUser) {
        setPlayer({ uid: 'local-guest', label: 'Guest (Local)', mode: 'local' })
      }
      return undefined
    }

    const unsubAuth = watchAuthState((fbUser) => {
      if (!active) return
      if (!fbUser) {
        if (sessionUser?.mode === 'firebase') {
          logoutUser()
          setSessionUser(null)
          setPendingEvents([])
        }
        ensureAnonymousPlayer()
          .then((info) => {
            if (active) setPlayer(info)
          })
          .catch(() => {
            if (active) setPlayer({ uid: 'local-guest', label: 'Guest (Local)', mode: 'local' })
          })
      } else if (fbUser.isAnonymous) {
        setPlayer({
          uid: fbUser.uid,
          label: `Citizen #${fbUser.uid.slice(0, 6)}`,
          mode: 'firebase',
        })
      } else if (sessionUser?.mode === 'firebase' && sessionUser.uid !== fbUser.uid) {
        logoutUser()
        setSessionUser(null)
        setPendingEvents([])
      }
    })

    return () => {
      active = false
      unsubAuth()
    }
  }, [sessionUser])

  // Ensure a returning user's custom Home City is recreated if missing on initial mount.
  useEffect(() => {
    if (sessionUser?.cityId && !existingCityIds.has(sessionUser.cityId)) {
      ensureCityCreatedFromSession(sessionUser)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionUser?.cityId, existingCityIds])

  // Auto-hurdles pause while actively inside a mini-game (only tick in 3D Hub) & cap at 2 below L21.
  useEffect(() => {
    if (activeGame !== 'hub') return undefined
    const timer = setInterval(() => {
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

  // Persist city progress locally and hydrate upward whenever Firestore/leaderboard entries update.
  useEffect(() => {
    saveCityStates(cityStates)
  }, [cityStates])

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
    setTimeout(() => {
      setPopups((prev) => prev.filter((item) => item.id !== id))
    }, 1500)
  }

  function triggerShake() {
    setIsShaking(false)
    requestAnimationFrame(() => setIsShaking(true))
    setTimeout(() => setIsShaking(false), 360)
  }

  function triggerCelebration(subtitle, title) {
    const id = ++vfxIdRef.current
    setConfettiBurstId(id)
    setBanner({ id, subtitle, title })
    playDholCelebration()
    setTimeout(() => {
      setBanner((prev) => (prev?.id === id ? null : prev))
    }, 2600)
  }

  // Ensure a registered/returning user's Home City exists across map, 3D hub, games & leaderboard!
  function ensureCityCreatedFromSession(session) {
    if (!session?.cityId) return
    if (existingCityIds.has(session.cityId)) return

    const newCity = buildCustomCity({
      name: session.cityName || session.cityId,
      state: session.cityState || 'India',
      nickname: session.cityNickname || 'Swachh City',
      lat: Number.isFinite(session.cityLat) ? session.cityLat : 22.5,
      lng: Number.isFinite(session.cityLng) ? session.cityLng : 79.0,
      landmark: session.landmarkName || `${session.cityName} Heritage Square`,
    })

    const nextCustom = [...customCities, newCity]
    customCitiesRef.current = nextCustom
    setCustomCities(nextCustom)
    saveCustomCities(nextCustom)
    setCityStates((prev) => ({ ...prev, [newCity.id]: resetCityState(newCity) }))
    setLeaderboardEntries((prev) => ({
      ...prev,
      ...buildDefaultLeaderboard([newCity]),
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
      setTimeout(() => {
        spawnPopup(
          `🛡️ Hurdle Cleared! +75 Bounty XP & +100 Pts!`,
          'horn',
          '38%',
        )
      }, 320)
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
      setTimeout(() => {
        spawnPopup(
          `${hurdleSpawned.icon} ${hurdleSpawned.title} (-${hurdleSpawned.dropAmount}%)`,
          'bad',
          '52%',
        )
      }, 750)
    }

    return { finalCity, bonusPoints: clearedHurdle ? 100 : 0 }
  }

  function handleAuthSuccess(session) {
    ensureCityCreatedFromSession(session)
    setSessionUser(session)
    setPendingEvents((prev) => prev.filter((ev) => ev.cityId === session.cityId))
    setShowAuthModal(false)
    setSelectedCityId(session.cityId)
    setActiveGame('hub')
    playDholCelebration()
    spawnPopup(`Welcome @${session.userId} · ${session.cityName} Ready! 🏙️`, 'good', '26%')
  }

  async function handleLogout() {
    await logoutUser()
    setSessionUser(null)
    setPendingEvents([])
    setSyncMessage('')
    setActiveGame('hub')
    playClick()
    spawnPopup('Logged out safely!', 'horn', '26%')
  }

  function handleSelectGameTab(modeId) {
    playClick()
    if (isVisitingOtherCity && modeId !== 'hub') {
      spawnPopup(`View-only! Switch to ${sessionUser.cityName} to play.`, 'bad', '28%')
      return
    }
    setActiveGame(modeId)
  }

  function handleEnterZone(zone) {
    playClick()
    if (isVisitingOtherCity) {
      spawnPopup(`View-only! You represent ${sessionUser.cityName}.`, 'bad', '28%')
      return
    }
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
      spawnPopup('No score yet — try again! 0 XP', 'bad', '34%')
      return
    }

    const { finalCity, bonusPoints } = applyProgression(updated, zoneId, xp, quipKind, isPerfect)
    setCityStates((prev) => ({ ...prev, [cityId]: finalCity }))
    queueMission(finalCity, missionType, points + bonusPoints)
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
      const previewCity = buildCustomCity({
        name: boardEntry.name || cityId,
        state: boardEntry.state || catalogMatch?.state || 'India',
        nickname: catalogMatch?.nickname || 'Swachh City',
        lat: catalogMatch?.lat ?? 22.5,
        lng: catalogMatch?.lng ?? 79.0,
        landmark: catalogMatch?.landmark || `${boardEntry.name || cityId} Heritage Square`,
      })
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

  function handleShareWhatsApp() {
    playClick()
    const shareUrl = window.location.origin
    window.open(
      `https://wa.me/?text=${encodeURIComponent(`${buildShareText()} ${shareUrl}`)}`,
      '_blank',
      'noopener,noreferrer',
    )
  }

  function handleShareX() {
    playClick()
    const shareUrl = window.location.origin
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(buildShareText())}&url=${encodeURIComponent(shareUrl)}`,
      '_blank',
      'noopener,noreferrer',
    )
  }

  async function handleCopyShare() {
    playClick()
    const shareUrl = window.location.origin
    const text = `${buildShareText()} ${shareUrl}`
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(text)
      spawnPopup('Share link copied! 📋', 'horn', '26%')
    } catch {
      spawnPopup('Copy blocked — use WhatsApp or Share X!', 'bad', '26%')
    }
  }

  async function handleSyncBatch() {
    if (!pendingEvents.length || isSyncing) return
    if (leaderboardMode === 'firebase' && !sessionUser) {
      playClick()
      setShowAuthModal(true)
      return
    }
    setIsSyncing(true)
    setSyncMessage('')
    try {
      const result = await flushMissionBatch({
        uid: sessionUser?.uid || player?.uid,
        sessionUser,
        pendingEvents,
        cities: allBaseCities,
        currentEntries: leaderboardEntries,
        currentUsers: userLeaderboard,
      })
      setLeaderboardEntries(result.entries)
      setUserLeaderboard(result.users)
      setPendingEvents([])
      playSuccess(streak + 1)
      setSyncMessage(
        `Synced ${result.syncedCount} game${result.syncedCount === 1 ? '' : 's'} to City & Citizen rankings${result.mode === 'firebase' ? ' (Firebase)!' : ' (local preview).'}`,
      )
    } catch (err) {
      playFail()
      triggerShake()
      setSyncMessage(
        err?.message || 'Could not sync right now — your scores remain queued safely.',
      )
    } finally {
      setIsSyncing(false)
    }
  }

  function handleResetLocalBoard() {
    playClick()
    clearSavedCityStates()
    const reset = resetLocalLeaderboard(allBaseCities)
    setLeaderboardEntries(reset.entries)
    setUserLeaderboard(reset.users)
    setCityStates(createInitialCityStates(allBaseCities))
    setStreak(0)
    setMissionCounter(0)
    setPendingEvents([])
    setSyncMessage('Local City & User leaderboards reset.')
  }

  return (
    <div className={`min-h-screen bg-cream flex flex-col ${isShaking ? 'sbq-shake' : ''}`}>
      <GameVfxOverlay popups={popups} confettiBurstId={confettiBurstId} banner={banner} />

      {showAuthModal && (
        <AuthModal
          cities={allBaseCities}
          defaultCityId={selectedCity?.id}
          onClose={() => setShowAuthModal(false)}
          onAuthSuccess={handleAuthSuccess}
        />
      )}

      <GameHudBar
        totalStars={totalStars}
        maxStars={maxStars}
        selectedCity={selectedCity}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        sessionUser={sessionUser}
        onOpenAuth={() => setShowAuthModal(true)}
        onLogout={handleLogout}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-3 sm:px-6 pt-3 sm:pt-4 pb-8 flex flex-col gap-5">
        {/* ONE UNIFIED MULTI-GAME ARCADE WINDOW (city search now lives inside Register!) */}
        {selectedCity && (
          <section className="overflow-hidden rounded-3xl border-[3px] border-ink bg-white shadow-[6px_6px_0_#1F2A24]">
            <div className="flex items-center justify-between gap-2 border-b-[3px] border-ink bg-ink px-3 py-2">
              <div className="flex min-w-0 flex-1 flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5">
                {ARCADE_MODES.map((mode) => {
                  const isActive = activeGame === mode.id
                  const isLocked = isVisitingOtherCity && mode.id !== 'hub'
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => handleSelectGameTab(mode.id)}
                      className={`shrink-0 whitespace-nowrap rounded-xl border-2 px-2.5 py-1.5 text-[11px] font-black transition-all ${
                        isLocked
                          ? 'cursor-not-allowed border-white/10 bg-white/5 text-cream/40'
                          : isActive
                            ? 'cursor-pointer border-saffron bg-saffron text-ink shadow-[2px_2px_0_#fff]'
                            : 'cursor-pointer border-white/15 bg-white/10 text-cream hover:bg-white/20'
                      }`}
                      title={isLocked ? `Switch to ${sessionUser.cityName} to play` : mode.label}
                    >
                      {isLocked ? '🔒 ' : `${mode.icon} `}
                      {mode.label}
                    </button>
                  )
                })}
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
                  <SwachhKaleshGame city={selectedCity} onComplete={handleKaleshComplete} />
                )}
                {!isVisitingOtherCity && activeGame === 'traffic' && (
                  <TrafficPatrolGame city={selectedCity} onComplete={handleTrafficComplete} />
                )}
                {!isVisitingOtherCity && activeGame === 'landmark' && (
                  <LandmarkDefenseGame city={selectedCity} onComplete={handleDefenseComplete} />
                )}
                {!isVisitingOtherCity && activeGame === 'kachra' && (
                  <KachraGaadiQuest
                    city={selectedCity}
                    onComplete={handleKachraComplete}
                    onMiss={handleQuestMiss}
                  />
                )}
                {!isVisitingOtherCity && activeGame === 'nala' && (
                  <NalaBlitzQuest city={selectedCity} onComplete={handleNalaComplete} />
                )}
                {!isVisitingOtherCity && activeGame === 'dilemma' && (
                  <DilemmaCard city={selectedCity} onChoose={handleCivicComplete} />
                )}
              </Suspense>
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
      </main>

      <footer className="py-4 text-center text-xs text-ink/60 border-t border-cream-warm">
        Swachh Bharat Quest · Built with React, Three.js, Canvas, Leaflet, Web Audio &amp; Firebase
      </footer>
    </div>
  )
}

export default App
