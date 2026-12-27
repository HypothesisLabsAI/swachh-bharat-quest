import { doc, onSnapshot, serverTimestamp, writeBatch } from 'firebase/firestore'
import { db, isFirebaseConfigured } from './firebase'
import { getCleanlinessTier } from '../data/cities'

const LEADERBOARD_DOC_PATH = ['leaderboards', 'national']
const LOCAL_STORAGE_KEY = 'swachh-bharat-quest-leaderboard-v1'

// Build the starter single-document leaderboard shape from local city JSON files.
export function buildDefaultLeaderboard(cities) {
  const entries = {}

  for (const city of cities) {
    const tier = getCleanlinessTier(city.stats.cleanlinessScore)
    entries[city.id] = {
      id: city.id,
      name: city.name,
      state: city.state,
      cleanlinessScore: city.stats.cleanlinessScore,
      level: tier.level,
      levelLabel: tier.label,
      missionsCompleted: 0,
      landmarksRestored: 0,
      updatedAt: new Date().toISOString(),
    }
  }

  return entries
}

// Read the cached localStorage leaderboard (used when Firebase keys aren't set).
function readLocalLeaderboard(cities) {
  const fallback = buildDefaultLeaderboard(cities)
  if (typeof localStorage === 'undefined') return fallback

  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return { ...fallback, ...parsed }
  } catch {
    return fallback
  }
}

function writeLocalLeaderboard(entries) {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(entries))
  } catch {
    // Ignore storage quota errors in restricted browsers.
  }
}

// Sort leaderboard entries highest cleanliness score first.
export function rankLeaderboardEntries(entriesMap = {}) {
  return Object.values(entriesMap).sort((a, b) => {
    if (b.cleanlinessScore !== a.cleanlinessScore) {
      return b.cleanlinessScore - a.cleanlinessScore
    }
    return b.missionsCompleted - a.missionsCompleted
  })
}

// Subscribe to the single-document national leaderboard (1 Firestore read!).
// Falls back cleanly to localStorage preview mode if Firebase is not configured.
export function subscribeToLeaderboard(cities, onUpdate) {
  if (!isFirebaseConfigured || !db) {
    const localEntries = readLocalLeaderboard(cities)
    onUpdate({
      entries: localEntries,
      mode: 'local',
      lastSyncedAt: null,
    })
    return () => {}
  }

  const ref = doc(db, ...LEADERBOARD_DOC_PATH)
  const unsubscribe = onSnapshot(
    ref,
    (snapshot) => {
      const defaults = buildDefaultLeaderboard(cities)
      const remoteCities = snapshot.exists() ? snapshot.data().cities || {} : {}
      onUpdate({
        entries: { ...defaults, ...remoteCities },
        mode: 'firebase',
        lastSyncedAt: snapshot.exists() ? snapshot.data().updatedAt || null : null,
      })
    },
    () => {
      // Fall back gracefully if offline or rules aren't published yet.
      onUpdate({
        entries: readLocalLeaderboard(cities),
        mode: 'local',
        lastSyncedAt: null,
      })
    },
  )

  return unsubscribe
}

// Flush a queue of completed missions in a SINGLE batched Firestore write.
// Batching reduces write usage on the free Firebase Spark Plan.
export async function flushMissionBatch({
  uid,
  pendingEvents,
  cities,
  currentEntries,
}) {
  if (!pendingEvents.length) {
    return { entries: currentEntries, syncedCount: 0, mode: isFirebaseConfigured ? 'firebase' : 'local' }
  }

  const nextEntries = { ...buildDefaultLeaderboard(cities), ...currentEntries }
  const updatedCityUpdates = {}

  for (const event of pendingEvents) {
    const prev = nextEntries[event.cityId] || {
      id: event.cityId,
      name: event.cityName,
      state: event.cityState,
      cleanlinessScore: event.cleanlinessScore,
      level: event.level,
      levelLabel: event.levelLabel,
      missionsCompleted: 0,
      landmarksRestored: 0,
    }

    const updated = {
      ...prev,
      cleanlinessScore: Math.max(prev.cleanlinessScore, event.cleanlinessScore),
      level: Math.max(prev.level, event.level),
      levelLabel:
        event.cleanlinessScore >= prev.cleanlinessScore
          ? event.levelLabel
          : prev.levelLabel,
      missionsCompleted: prev.missionsCompleted + 1,
      landmarksRestored:
        prev.landmarksRestored + (event.type === 'landmark' ? 1 : 0),
      updatedAt: new Date().toISOString(),
    }

    nextEntries[event.cityId] = updated
    updatedCityUpdates[event.cityId] = updated
  }

  if (!isFirebaseConfigured || !db || !uid || uid === 'local-guest') {
    writeLocalLeaderboard(nextEntries)
    return {
      entries: nextEntries,
      syncedCount: pendingEvents.length,
      mode: 'local',
    }
  }

  // Atomic Firestore writeBatch: player log doc + single leaderboard doc.
  const batch = writeBatch(db)
  const sessionDocRef = doc(db, 'players', uid, 'batches', `${Date.now()}`)
  const leaderboardRef = doc(db, ...LEADERBOARD_DOC_PATH)

  batch.set(sessionDocRef, {
    events: pendingEvents,
    eventCount: pendingEvents.length,
    createdAt: serverTimestamp(),
  })

  batch.set(
    leaderboardRef,
    {
      cities: updatedCityUpdates,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  )

  await batch.commit()

  return {
    entries: nextEntries,
    syncedCount: pendingEvents.length,
    mode: 'firebase',
  }
}

// Reset local preview leaderboard back to starter JSON values.
export function resetLocalLeaderboard(cities) {
  const defaults = buildDefaultLeaderboard(cities)
  writeLocalLeaderboard(defaults)
  return defaults
}
