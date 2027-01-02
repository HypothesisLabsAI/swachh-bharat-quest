import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildDefaultLeaderboard,
  chunkMissionEvents,
  flushMissionBatch,
  loadPendingEvents,
  normalizeCoordinates,
  rankLeaderboardEntries,
  rankUserEntries,
  savePendingEvents,
} from '../src/services/leaderboardService.js'
import {
  buildCustomCity,
  hashString,
  searchIndianCities,
  slugifyCity,
} from '../src/services/citySearchService.js'
import {
  checkPasswordStrength,
  clearStoredSession,
  getLockoutRemainingSeconds,
  getStoredSession,
  isValidEmail,
  isValidUserId,
  loginUser,
  normalizeUserId,
  registerUser,
  sanitizeText,
} from '../src/services/authService.js'

function installMemoryStorage() {
  const store = new Map()
  const prev = globalThis.localStorage
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(String(k), String(v)),
    removeItem: (k) => store.delete(String(k)),
  }
  return () => {
    if (prev === undefined) delete globalThis.localStorage
    else globalThis.localStorage = prev
  }
}

test('normalizeCoordinates validates India lat/lng bounds and rounds to 2 decimals', () => {
  assert.deepEqual(normalizeCoordinates([26.9124, 75.7873]), [26.91, 75.79])
  assert.equal(normalizeCoordinates([75.78, 26.91]), null)
  assert.equal(normalizeCoordinates([0, 0]), null)
  assert.equal(normalizeCoordinates([NaN, 75]), null)
  assert.equal(normalizeCoordinates('26.9,75.7'), null)
})

test('chunkMissionEvents enforces <= 25 event count, <= 14000 points cap, and drops invalid events', () => {
  const thirtyEvents = Array.from({ length: 30 }, (_, i) => ({
    id: `ev-${i}`,
    cityId: 'jaipur',
    points: 200,
  }))
  const chunksByCount = chunkMissionEvents(thirtyEvents, 25, 14000)
  assert.equal(chunksByCount.length, 2)
  assert.equal(chunksByCount[0].length, 25)
  assert.equal(chunksByCount[1].length, 5)

  const heavyAndBad = [
    { id: 'bad-nan', cityId: 'jaipur', points: Number.NaN },
    { id: 'bad-zero', cityId: 'jaipur', points: 0 },
    { id: 'bad-neg', cityId: 'jaipur', points: -50 },
    { id: 'h1', cityId: 'jaipur', points: 9000 },
    { id: 'h2', cityId: 'jaipur', points: 6000 },
    { id: 'h3', cityId: 'jaipur', points: 25000 },
  ]
  const chunksByPts = chunkMissionEvents(heavyAndBad, 25, 14000)
  assert.equal(chunksByPts.length, 3)
  assert.equal(chunksByPts[0][0].points, 9000)
  assert.equal(chunksByPts[1][0].points, 6000)
  assert.equal(chunksByPts[2][0].points, 14000)
})

test('rankLeaderboardEntries & rankUserEntries sort deterministically and filter per-game scores', () => {
  const citiesRanked = rankLeaderboardEntries({
    a: { id: 'a', cleanlinessScore: 80, citizenPoints: 200, missionsCompleted: 2 },
    b: { id: 'b', cleanlinessScore: 80, citizenPoints: 200, missionsCompleted: 5 },
    c: { id: 'c', cleanlinessScore: 90, citizenPoints: 300, missionsCompleted: 1 },
  })
  assert.deepEqual(
    citiesRanked.map((c) => c.id),
    ['c', 'b', 'a'],
  )

  const users = {
    u1: { userId: 'u1', totalScore: 500, gamesPlayed: 2, gameBests: { 'swachh-kalesh': 400 } },
    u2: { userId: 'u2', totalScore: 900, gamesPlayed: 3, gameBests: { 'nala-blitz': 350 } },
    u3: { userId: 'u3', totalScore: 0, gamesPlayed: 0, gameBests: {} },
  }
  assert.deepEqual(
    rankUserEntries(users, 'all').map((u) => u.userId),
    ['u2', 'u1'],
  )
  assert.deepEqual(
    rankUserEntries(users, 'swachh-kalesh').map((u) => u.userId),
    ['u1'],
  )
})

test('pendingEvents storage scopes per account and strips malformed records', () => {
  const restore = installMemoryStorage()
  try {
    savePendingEvents(
      [
        { cityId: 'jaipur', points: 120 },
        { cityId: 'jaipur', points: 0 },
        { points: 50 },
      ],
      'uid-xyz',
    )
    const loaded = loadPendingEvents('uid-xyz')
    assert.equal(loaded.length, 1)
    assert.ok(loaded[0].id)
    assert.equal(loadPendingEvents('guest').length, 0)
  } finally {
    restore()
  }
})

test('citySearchService handles slugs, unsigned hashes, offline directory, and prototype keys', async () => {
  const restore = installMemoryStorage()
  const prevFetch = globalThis.fetch
  let fetchCalled = 0
  globalThis.fetch = async () => {
    fetchCalled += 1
    return { ok: true, json: async () => [] }
  }

  try {
    assert.equal(slugifyCity('  Navi Mumbai!! '), 'navi-mumbai')
    assert.equal(slugifyCity('   '), '')
    assert.ok(slugifyCity('जयपुर').startsWith('city-'))

    const h = hashString('Swachh Bharat')
    assert.ok(Number.isInteger(h) && h >= 0 && h <= 0xffffffff)

    const custom = buildCustomCity({ name: 'Ujjain', state: 'Madhya Pradesh', lat: 23.17, lng: 75.78 })
    assert.equal(custom.id, 'ujjain')
    assert.equal(custom.isCustom, true)
    assert.equal('budgetLakhs' in custom.stats, false)

    const dirRes = await searchIndianCities('Mysuru')
    assert.equal(dirRes.source, 'directory')
    assert.ok(dirRes.results.length >= 1)
    assert.equal(fetchCalled, 0)

    const protoRes = await searchIndianCities('constructor')
    assert.deepEqual(protoRes.results, [])
    assert.equal(fetchCalled, 1)
  } finally {
    globalThis.fetch = prevFetch
    restore()
  }
})

test('authService helpers sanitize input and validate IDs, emails, and password strength', () => {
  assert.equal(sanitizeText('  Hi\u0000There  ', 10), 'HiThere')
  assert.equal(normalizeUserId(' @Swachh_Hero '), 'swachh_hero')
  assert.equal(isValidUserId('swachh_hero'), true)
  assert.equal(isValidUserId('ab'), false)
  assert.equal(isValidUserId('Bad-Name'), false)
  assert.equal(isValidEmail('citizen@example.in'), true)
  assert.equal(isValidEmail('invalid@'), false)
  assert.equal(checkPasswordStrength('Weak1').ok, false)
  assert.equal(checkPasswordStrength('Swachh2026!').ok, true)
})

test('flushMissionBatch updates local rankings and enforces the one-city lock', async () => {
  const restore = installMemoryStorage()
  try {
    const cities = [
      { id: 'jaipur', name: 'Jaipur', state: 'Rajasthan', coordinates: [26.91, 75.79], stats: { cleanlinessScore: 60 } },
      { id: 'indore', name: 'Indore', state: 'Madhya Pradesh', coordinates: [22.72, 75.86], stats: { cleanlinessScore: 90 } },
    ]
    const initialEntries = buildDefaultLeaderboard(cities)
    const sessionUser = {
      uid: 'local_clean_bot',
      userId: 'clean_bot',
      cityId: 'jaipur',
      cityName: 'Jaipur',
      mode: 'local',
    }

    const res = await flushMissionBatch({
      uid: sessionUser.uid,
      sessionUser,
      pendingEvents: [
        {
          id: 'ev-1',
          cityId: 'jaipur',
          cityName: 'Jaipur',
          cityState: 'Rajasthan',
          type: 'swachh-kalesh',
          points: 320,
          cleanlinessScore: 74,
          level: 4,
          levelLabel: 'Starter Ward',
        },
        {
          id: 'ev-foreign',
          cityId: 'indore',
          cityName: 'Indore',
          cityState: 'Madhya Pradesh',
          type: 'swachh-kalesh',
          points: 999,
          cleanlinessScore: 95,
          level: 12,
        },
      ],
      cities,
      currentEntries: initialEntries,
      currentUsers: {},
    })

    assert.equal(res.mode, 'local')
    assert.equal(res.syncedCount, 1)
    assert.equal(res.entries.jaipur.citizenPoints, 320)
    assert.equal(res.entries.jaipur.missionsCompleted, 1)
    assert.equal(res.entries.indore.citizenPoints, 0)
    assert.equal(res.entries.indore.missionsCompleted, 0)
    assert.equal(res.users.clean_bot.totalScore, 320)
    assert.equal(res.users.clean_bot.gameBests['swachh-kalesh'], 320)
  } finally {
    restore()
  }
})

test('authService local registration, login, duplicate guard, and 5-try lockout work cleanly', async () => {
  const restore = installMemoryStorage()
  try {
    const reg = await registerUser({
      fullName: 'Aanya Sharma',
      userId: '@Aanya_Clean',
      email: 'aanya@example.in',
      cityId: 'indore',
      cityName: 'Indore',
      cityState: 'Madhya Pradesh',
      cityLat: 22.72,
      cityLng: 75.86,
      cityNickname: 'Cleanest City',
      landmarkName: 'Rajwada Square',
      password: 'Swachh2026!',
    })
    assert.equal(reg.userId, 'aanya_clean')
    assert.equal(reg.mode, 'local')
    assert.equal(getStoredSession()?.cityId, 'indore')

    await assert.rejects(
      () =>
        registerUser({
          fullName: 'Duplicate User',
          userId: 'aanya_clean',
          email: 'dup@example.in',
          cityId: 'jaipur',
          cityName: 'Jaipur',
          password: 'Swachh2026!',
        }),
      /already registered/i,
    )

    clearStoredSession()
    assert.equal(getStoredSession(), null)

    const loggedIn = await loginUser({ userId: 'aanya_clean', password: 'Swachh2026!' })
    assert.equal(loggedIn.cityId, 'indore')

    for (let i = 0; i < 4; i++) {
      await assert.rejects(
        () => loginUser({ userId: 'aanya_clean', password: 'WrongPassword1' }),
        /Invalid User ID or password/i,
      )
    }

    await assert.rejects(
      () => loginUser({ userId: 'aanya_clean', password: 'WrongPassword1' }),
      /locked for 30s/i,
    )
    assert.ok(getLockoutRemainingSeconds() > 0)

    await assert.rejects(
      () => loginUser({ userId: 'aanya_clean', password: 'Swachh2026!' }),
      /Too many failed attempts/i,
    )
  } finally {
    restore()
  }
})
