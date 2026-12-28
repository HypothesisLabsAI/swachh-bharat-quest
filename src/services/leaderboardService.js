import {
  FieldPath,
  doc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore'
import { db, isFirebaseConfigured } from './firebase.js'
import { getLevelProgressFromXp, getStarterXpForScore } from '../engine/progressionEngine.js'

const CITY_BOARD_PATH = ['leaderboards', 'national']
const USER_BOARD_PATH = ['leaderboards', 'users']
const LOCAL_CITY_KEY = 'swachh-bharat-quest-leaderboard-v1'
const LOCAL_USER_KEY = 'swachh-bharat-quest-user-leaderboard-v1'
const PENDING_EVENTS_KEY = 'swachh-bharat-quest-pending-events-v1'

export function normalizeCoordinates(coords) {
  if (!Array.isArray(coords) || coords.length !== 2) return null
  const [lat, lng] = coords
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  if (lat < 5 || lat > 38 || lng < 65 || lng > 99) return null
  return [Number(lat.toFixed(2)), Number(lng.toFixed(2))]
}

function getScopedPendingKey(scope = 'guest') {
  return scope && scope !== 'guest'
    ? `${PENDING_EVENTS_KEY}:${scope}`
    : PENDING_EVENTS_KEY
}

export function loadPendingEvents(scope = 'guest') {
  if (typeof localStorage === 'undefined') return []
  try {
    const raw = localStorage.getItem(getScopedPendingKey(scope))
    const parsed = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((ev) => {
        if (!ev || typeof ev !== 'object' || typeof ev.cityId !== 'string') return false
        const pts = Number(ev.points)
        return Number.isFinite(pts) && pts > 0
      })
      .map((ev, idx) => ({
        ...ev,
        id: ev.id || `${ev.timestamp || Date.now()}-${idx}`,
      }))
  } catch {
    return []
  }
}

export function savePendingEvents(events = [], scope = 'guest') {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(getScopedPendingKey(scope), JSON.stringify(events))
  } catch {
    // Ignore storage quota limits.
  }
}

// Split pending events into safe batches honoring Firestore's <= 25 events & <= 15,000 pts cap.
export function chunkMissionEvents(events = [], maxCount = 25, maxPoints = 14000) {
  const chunks = []
  let current = []
  let currentPts = 0

  for (const ev of events) {
    if (!ev || typeof ev !== 'object') continue
    const rawPts = Number(ev.points)
    const pts = Number.isFinite(rawPts)
      ? Math.min(maxPoints, Math.max(0, Math.round(rawPts)))
      : 0
    if (pts <= 0) continue
    const safeEvent = pts === ev.points ? ev : { ...ev, points: pts }

    if (
      current.length > 0 &&
      (current.length >= maxCount || currentPts + pts > maxPoints)
    ) {
      chunks.push(current)
      current = []
      currentPts = 0
    }
    current.push(safeEvent)
    currentPts += pts
  }

  if (current.length > 0) chunks.push(current)
  return chunks
}

export function buildDefaultLeaderboard(cities) {
  const entries = {}
  for (const city of cities) {
    const score = city.stats.cleanlinessScore
    const prog = getLevelProgressFromXp(city.totalXp ?? getStarterXpForScore(score))
    const coords = normalizeCoordinates(city.coordinates)
    entries[city.id] = {
      id: city.id,
      name: city.name,
      state: city.state,
      ...(coords ? { coordinates: coords } : {}),
      cleanlinessScore: score,
      level: city.level || prog.level,
      levelLabel: prog.tier.label,
      missionsCompleted: 0,
      citizenPoints: 0,
      updatedAt: new Date().toISOString(),
    }
  }
  return entries
}

function readLocal(key, fallback) {
  if (typeof localStorage === 'undefined') return fallback
  try {
    const raw = localStorage.getItem(key)
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback
  } catch {
    return fallback
  }
}

function writeLocal(key, value) {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage quota errors.
  }
}

export function rankLeaderboardEntries(entriesMap = {}) {
  return Object.values(entriesMap).sort((a, b) => {
    const scoreA = (a.cleanlinessScore || 0) * 10 + (a.citizenPoints || 0)
    const scoreB = (b.cleanlinessScore || 0) * 10 + (b.citizenPoints || 0)
    if (scoreB !== scoreA) return scoreB - scoreA
    return (b.missionsCompleted || 0) - (a.missionsCompleted || 0)
  })
}

export function rankUserEntries(usersMap = {}, gameKey = 'all') {
  return Object.values(usersMap)
    .map((u) => {
      const displayScore =
        gameKey === 'all' ? u.totalScore || 0 : u.gameBests?.[gameKey] || 0
      return { ...u, displayScore }
    })
    .filter((u) => (gameKey === 'all' ? u.gamesPlayed > 0 : u.displayScore > 0))
    .sort((a, b) => {
      if (b.displayScore !== a.displayScore) return b.displayScore - a.displayScore
      return (b.gamesPlayed || 0) - (a.gamesPlayed || 0)
    })
}

export function subscribeToLeaderboard(cities, onUpdate) {
  if (!isFirebaseConfigured || !db) {
    onUpdate({
      entries: readLocal(LOCAL_CITY_KEY, buildDefaultLeaderboard(cities)),
      users: readLocal(LOCAL_USER_KEY, {}),
      mode: 'local',
    })
    return () => {}
  }

  let latestCities = buildDefaultLeaderboard(cities)
  let latestUsers = {}

  const emit = () => {
    onUpdate({
      entries: latestCities,
      users: latestUsers,
      mode: 'firebase',
    })
  }

  const unsubCities = onSnapshot(
    doc(db, ...CITY_BOARD_PATH),
    (snapshot) => {
      const defaults = buildDefaultLeaderboard(cities)
      const remote = snapshot.exists() ? snapshot.data().cities || {} : {}
      latestCities = { ...defaults, ...remote }
      emit()
    },
    () => {
      onUpdate({
        entries: readLocal(LOCAL_CITY_KEY, buildDefaultLeaderboard(cities)),
        users: readLocal(LOCAL_USER_KEY, {}),
        mode: 'offline',
      })
    },
  )

  const unsubUsers = onSnapshot(
    doc(db, ...USER_BOARD_PATH),
    (snapshot) => {
      latestUsers = snapshot.exists() ? snapshot.data().users || {} : {}
      emit()
    },
    () => {},
  )

  return () => {
    unsubCities()
    unsubUsers()
  }
}

export async function flushMissionBatch({
  uid,
  sessionUser,
  pendingEvents,
  cities,
  currentEntries,
  currentUsers = {},
}) {
  if (!pendingEvents.length) {
    return {
      entries: currentEntries,
      users: currentUsers,
      syncedCount: 0,
      mode: isFirebaseConfigured ? 'firebase' : 'local',
    }
  }

  const nextEntries = { ...buildDefaultLeaderboard(cities), ...currentEntries }
  const nextUsers = { ...currentUsers }
  const updatedCityUpdates = {}
  const updatedUserUpdates = {}
  const acceptedEvents = []

  for (const event of pendingEvents) {
    // Hard anti-cheat rule: a signed-in user can ONLY update their own registered Home City!
    if (sessionUser?.cityId && event.cityId !== sessionUser.cityId) {
      continue
    }

    const pts = Math.max(0, Math.round(event.points || 0))
    if (pts <= 0) {
      continue
    }

    acceptedEvents.push(event)

    const prevCity = nextEntries[event.cityId] || {
      id: event.cityId,
      name: event.cityName,
      state: event.cityState,
      cleanlinessScore: event.cleanlinessScore,
      level: event.level,
      levelLabel: event.levelLabel,
      missionsCompleted: 0,
      citizenPoints: 0,
    }

    const eventCoords = normalizeCoordinates(event.coordinates)
    const resolvedCoords = normalizeCoordinates(prevCity.coordinates) || eventCoords
    const updatedCity = {
      ...prevCity,
      ...(resolvedCoords ? { coordinates: resolvedCoords } : {}),
      cleanlinessScore: Math.max(prevCity.cleanlinessScore || 0, event.cleanlinessScore || 0),
      level: Math.max(prevCity.level || 1, event.level || 1),
      levelLabel: event.levelLabel || prevCity.levelLabel,
      missionsCompleted: (prevCity.missionsCompleted || 0) + 1,
      citizenPoints: (prevCity.citizenPoints || 0) + pts,
      updatedAt: new Date().toISOString(),
    }

    nextEntries[event.cityId] = updatedCity
    updatedCityUpdates[event.cityId] = updatedCity

    if (sessionUser?.userId) {
      const key = sessionUser.userId
      const prevUser = nextUsers[key] || {
        userId: sessionUser.userId,
        cityId: sessionUser.cityId,
        cityName: sessionUser.cityName,
        totalScore: 0,
        gamesPlayed: 0,
        gameBests: {},
      }
      const prevBest = prevUser.gameBests?.[event.type] || 0
      // Never write PII (fullName, email) into public leaderboards/users!
      const updatedUser = {
        userId: sessionUser.userId,
        cityId: sessionUser.cityId,
        cityName: sessionUser.cityName,
        totalScore: (prevUser.totalScore || 0) + pts,
        gamesPlayed: (prevUser.gamesPlayed || 0) + 1,
        gameBests: {
          ...(prevUser.gameBests || {}),
          [event.type]: Math.max(prevBest, pts),
        },
        updatedAt: new Date().toISOString(),
      }
      nextUsers[key] = updatedUser
      updatedUserUpdates[key] = updatedUser
    }
  }

  if (acceptedEvents.length === 0) {
    return {
      entries: currentEntries,
      users: currentUsers,
      syncedCount: 0,
      mode: isFirebaseConfigured ? 'firebase' : 'local',
    }
  }

  if (!isFirebaseConfigured || !db || !uid || uid.startsWith('local')) {
    writeLocal(LOCAL_CITY_KEY, nextEntries)
    writeLocal(LOCAL_USER_KEY, nextUsers)
    return {
      entries: nextEntries,
      users: nextUsers,
      syncedCount: acceptedEvents.length,
      mode: 'local',
    }
  }

  // In live Firebase mode, only signed-in registered citizens may write to global boards!
  if (!sessionUser?.userId || !sessionUser?.cityId || sessionUser.mode !== 'firebase') {
    throw new Error('Please register or sign in to sync scores to Firebase rankings.')
  }

  const targetCityId = sessionUser.cityId
  const targetUserId = sessionUser.userId
  const cityUpdateDelta = updatedCityUpdates[targetCityId]
  const userUpdateDelta = updatedUserUpdates[targetUserId]
  if (!cityUpdateDelta || !userUpdateDelta) {
    return {
      entries: currentEntries,
      users: currentUsers,
      syncedCount: 0,
      mode: 'firebase',
    }
  }

  // Keep individual batch syncs bounded within Firestore's 25-event & 15,000-pt anti-abuse ceiling.
  const boundedEvents = acceptedEvents.slice(-25)

  // Sum deltas from boundedEvents for transactional merge with authoritative server state!
  let deltaPoints = 0
  let maxCleanliness = 0
  let maxLevel = 1
  let latestLabel = cityUpdateDelta.levelLabel
  let latestCoords = normalizeCoordinates(cityUpdateDelta.coordinates)
  const batchGameBests = {}

  for (const event of boundedEvents) {
    const pts = Math.max(0, Math.round(event.points || 0))
    deltaPoints += pts
    maxCleanliness = Math.max(maxCleanliness, event.cleanlinessScore || 0)
    maxLevel = Math.max(maxLevel, event.level || 1)
    if (event.levelLabel) latestLabel = event.levelLabel
    if (!latestCoords) latestCoords = normalizeCoordinates(event.coordinates)
    batchGameBests[event.type] = Math.max(batchGameBests[event.type] || 0, pts)
  }

  const cityBoardRef = doc(db, ...CITY_BOARD_PATH)
  const userBoardRef = doc(db, ...USER_BOARD_PATH)
  const batchId = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  const batchRef = doc(db, 'players', uid, 'batches', batchId)

  const txResult = await runTransaction(db, async (tx) => {
    // 1. Read authoritative server state first (prevents concurrent overwrite races!)
    const [citySnap, userSnap] = await Promise.all([
      tx.get(cityBoardRef),
      tx.get(userBoardRef),
    ])

    const serverCities = citySnap.exists() ? citySnap.data().cities || {} : {}
    const serverUsers = userSnap.exists() ? userSnap.data().users || {} : {}

    const prevServerCity = serverCities[targetCityId] || {
      id: targetCityId,
      name: sessionUser.cityName || cityUpdateDelta.name,
      state: sessionUser.cityState || cityUpdateDelta.state || 'India',
      cleanlinessScore: maxCleanliness,
      level: maxLevel,
      levelLabel: latestLabel,
      missionsCompleted: 0,
      citizenPoints: 0,
    }

    const resolvedCoords = normalizeCoordinates(prevServerCity.coordinates) || latestCoords
    const mergedCity = {
      ...prevServerCity,
      id: targetCityId,
      name: prevServerCity.name || sessionUser.cityName || targetCityId,
      state: prevServerCity.state || sessionUser.cityState || 'India',
      ...(resolvedCoords ? { coordinates: resolvedCoords } : {}),
      cleanlinessScore: Math.round(
        Math.max(0, Math.min(100, Math.max(prevServerCity.cleanlinessScore || 0, maxCleanliness))),
      ),
      level: Math.round(Math.max(1, Math.min(50, Math.max(prevServerCity.level || 1, maxLevel)))),
      levelLabel: latestLabel || prevServerCity.levelLabel,
      missionsCompleted: Math.round((prevServerCity.missionsCompleted || 0) + boundedEvents.length),
      citizenPoints: Math.round((prevServerCity.citizenPoints || 0) + deltaPoints),
      updatedAt: new Date().toISOString(),
    }

    const prevServerUser = serverUsers[targetUserId] || {
      userId: targetUserId,
      cityId: targetCityId,
      cityName: sessionUser.cityName || targetCityId,
      totalScore: 0,
      gamesPlayed: 0,
      gameBests: {},
    }

    const mergedBests = { ...(prevServerUser.gameBests || {}) }
    for (const [gameType, bestPts] of Object.entries(batchGameBests)) {
      mergedBests[gameType] = Math.max(mergedBests[gameType] || 0, bestPts)
    }

    // Explicitly omit PII (fullName, email) from the public leaderboards/users document!
    const mergedUser = {
      userId: targetUserId,
      cityId: targetCityId,
      cityName: sessionUser.cityName || prevServerUser.cityName || targetCityId,
      totalScore: Math.round((prevServerUser.totalScore || 0) + deltaPoints),
      gamesPlayed: Math.round((prevServerUser.gamesPlayed || 0) + boundedEvents.length),
      gameBests: mergedBests,
      updatedAt: new Date().toISOString(),
    }

    // 2. Write batch history + city board + user board atomically inside transaction
    tx.set(batchRef, {
      events: boundedEvents,
      eventCount: boundedEvents.length,
      createdAt: serverTimestamp(),
    })

    if (citySnap.exists()) {
      tx.update(
        cityBoardRef,
        new FieldPath('cities', targetCityId),
        mergedCity,
        new FieldPath('updatedAt'),
        serverTimestamp(),
      )
    } else {
      tx.set(cityBoardRef, {
        cities: { [targetCityId]: mergedCity },
        updatedAt: serverTimestamp(),
      })
    }

    if (userSnap.exists()) {
      tx.update(
        userBoardRef,
        new FieldPath('users', targetUserId),
        mergedUser,
        new FieldPath('updatedAt'),
        serverTimestamp(),
      )
    } else {
      tx.set(userBoardRef, {
        users: { [targetUserId]: mergedUser },
        updatedAt: serverTimestamp(),
      })
    }

    return { mergedCity, mergedUser }
  })

  nextEntries[targetCityId] = txResult.mergedCity
  nextUsers[targetUserId] = txResult.mergedUser

  return {
    entries: nextEntries,
    users: nextUsers,
    syncedCount: boundedEvents.length,
    mode: 'firebase',
  }
}

export function resetLocalLeaderboard(cities) {
  const defaults = buildDefaultLeaderboard(cities)
  writeLocal(LOCAL_CITY_KEY, defaults)
  writeLocal(LOCAL_USER_KEY, {})
  return { entries: defaults, users: {} }
}
