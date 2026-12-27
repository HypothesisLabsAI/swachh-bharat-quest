import { doc, onSnapshot, serverTimestamp, writeBatch } from 'firebase/firestore'
import { db, isFirebaseConfigured } from './firebase'
import { getLevelProgressFromXp, getStarterXpForScore } from '../engine/progressionEngine'

const CITY_BOARD_PATH = ['leaderboards', 'national']
const USER_BOARD_PATH = ['leaderboards', 'users']
const LOCAL_CITY_KEY = 'swachh-bharat-quest-leaderboard-v1'
const LOCAL_USER_KEY = 'swachh-bharat-quest-user-leaderboard-v1'

export function buildDefaultLeaderboard(cities) {
  const entries = {}
  for (const city of cities) {
    const score = city.stats.cleanlinessScore
    const prog = getLevelProgressFromXp(city.totalXp ?? getStarterXpForScore(score))
    entries[city.id] = {
      id: city.id,
      name: city.name,
      state: city.state,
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
        mode: 'local',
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

    const updatedCity = {
      ...prevCity,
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
        fullName: sessionUser.fullName || sessionUser.userId,
        cityId: sessionUser.cityId,
        cityName: sessionUser.cityName,
        totalScore: 0,
        gamesPlayed: 0,
        gameBests: {},
      }
      const prevBest = prevUser.gameBests?.[event.type] || 0
      const updatedUser = {
        ...prevUser,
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

  const batch = writeBatch(db)
  batch.set(doc(db, 'players', uid, 'batches', `${Date.now()}`), {
    events: acceptedEvents,
    eventCount: acceptedEvents.length,
    createdAt: serverTimestamp(),
  })

  batch.set(
    doc(db, ...CITY_BOARD_PATH),
    { cities: updatedCityUpdates, updatedAt: serverTimestamp() },
    { merge: true },
  )

  if (Object.keys(updatedUserUpdates).length > 0) {
    batch.set(
      doc(db, ...USER_BOARD_PATH),
      { users: updatedUserUpdates, updatedAt: serverTimestamp() },
      { merge: true },
    )
  }

  await batch.commit()

  return {
    entries: nextEntries,
    users: nextUsers,
    syncedCount: acceptedEvents.length,
    mode: 'firebase',
  }
}

export function resetLocalLeaderboard(cities) {
  const defaults = buildDefaultLeaderboard(cities)
  writeLocal(LOCAL_CITY_KEY, defaults)
  writeLocal(LOCAL_USER_KEY, {})
  return { entries: defaults, users: {} }
}
