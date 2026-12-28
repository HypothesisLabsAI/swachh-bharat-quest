import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CITY_ZONES,
  DAILY_BONUS_XP,
  MAX_CITY_LEVEL,
  addCityXp,
  applyZoneCleanup,
  createInitialZones,
  getCumulativeXpForLevel,
  getDailyChecklistStatus,
  getLevelProgressFromXp,
  getLocalDateKey,
  getStarterXpForScore,
  getXpForNextLevel,
  loadDailyStreak,
  recordDailyMissionProgress,
  saveDailyStreak,
  spawnDirtHurdle,
} from '../src/engine/progressionEngine.js'

function installMemoryStorage() {
  const store = new Map()
  const prev = globalThis.localStorage
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => {
      store.set(String(k), String(v))
    },
    removeItem: (k) => {
      store.delete(String(k))
    },
    clear: () => store.clear(),
  }
  return () => {
    if (prev === undefined) delete globalThis.localStorage
    else globalThis.localStorage = prev
  }
}

test('50-level XP curve increases monotonically and caps cleanly at L50', () => {
  let prevNeeded = 0
  let prevCumulative = -1
  for (let lvl = 1; lvl < MAX_CITY_LEVEL; lvl++) {
    const needed = getXpForNextLevel(lvl)
    const cum = getCumulativeXpForLevel(lvl)
    assert.ok(needed > prevNeeded, `XP needed for L${lvl} should increase`)
    assert.ok(cum > prevCumulative, `Cumulative XP for L${lvl} should increase`)
    prevNeeded = needed
    prevCumulative = cum
  }
  assert.equal(getXpForNextLevel(MAX_CITY_LEVEL), 0)

  const maxTotal = getCumulativeXpForLevel(MAX_CITY_LEVEL)
  const maxProg = getLevelProgressFromXp(maxTotal + 5000)
  assert.equal(maxProg.level, MAX_CITY_LEVEL)
  assert.equal(maxProg.isMaxLevel, true)
  assert.equal(maxProg.progressPct, 100)

  assert.equal(getLevelProgressFromXp(-50).level, 1)
})

test('getStarterXpForScore and addCityXp calculate level progression accurately', () => {
  assert.equal(getStarterXpForScore(30), 0)
  assert.ok(getStarterXpForScore(80) > getStarterXpForScore(55))

  const baseCity = {
    id: 'jaipur',
    stats: { cleanlinessScore: 40 },
    totalXp: 0,
    level: 1,
  }
  const firstBoost = addCityXp(baseCity, getXpForNextLevel(1) + 10)
  assert.equal(firstBoost.leveledUp, true)
  assert.equal(firstBoost.prevLevel, 1)
  assert.equal(firstBoost.newLevel, 2)
})

test('zones, hurdles, and applyZoneCleanup maintain bounds and clear matching hurdles', () => {
  const zones = createInitialZones(60)
  assert.equal(Object.keys(zones).length, CITY_ZONES.length)

  const city = {
    id: 'indore',
    stats: { cleanlinessScore: 60 },
    zones,
    activeHurdles: [],
  }

  const { city: dirtied, hurdle } = spawnDirtHurdle(city)
  assert.equal(dirtied.activeHurdles.length, 1)
  assert.ok(dirtied.zones[hurdle.zoneId] >= 10)

  const cleaned = applyZoneCleanup(dirtied, hurdle.zoneId, 150)
  assert.equal(cleaned.zones[hurdle.zoneId], 100)
  assert.equal(cleaned.activeHurdles.length, 0)
})

test('Daily Swachh Streak & 3-Goal Checklist rolls over dates, awards bonus once, and isolates scopes', () => {
  const restore = installMemoryStorage()
  try {
    const day1 = new Date(2026, 11, 20, 10, 0, 0)
    const day2 = new Date(2026, 11, 21, 10, 0, 0)
    const day4 = new Date(2026, 11, 23, 10, 0, 0)

    let state = loadDailyStreak('uid-alpha', day1)
    assert.equal(state.dateKey, getLocalDateKey(day1))
    assert.equal(state.streakDays, 0)

    let res = recordDailyMissionProgress(state, { missionType: 'swachh-kalesh', isPerfect: true }, day1)
    assert.equal(res.bonusXpAwarded, 0)
    assert.equal(res.state.streakDays, 1)

    res = recordDailyMissionProgress(res.state, { missionType: 'kachra-gaadi' }, day1)
    assert.equal(res.bonusXpAwarded, 0)

    res = recordDailyMissionProgress(res.state, { missionType: 'nala-blitz' }, day1)
    assert.equal(res.checklist.allDone, true)
    assert.equal(res.bonusXpAwarded, DAILY_BONUS_XP)
    assert.equal(res.state.bonusClaimedToday, true)

    // Completing a 4th mission on Day 1 must NOT award bonus XP twice
    res = recordDailyMissionProgress(res.state, { missionType: 'civic-quiz' }, day1)
    assert.equal(res.bonusXpAwarded, 0)
    saveDailyStreak(res.state, 'uid-alpha')

    // Another scope stays clean & isolated
    const guestDay1 = loadDailyStreak('guest', day1)
    assert.equal(guestDay1.gamesToday, 0)

    // Day 2 consecutive login keeps streak alive & resets daily progress
    const day2Loaded = loadDailyStreak('uid-alpha', day2)
    assert.equal(day2Loaded.streakDays, 1)
    assert.equal(day2Loaded.gamesToday, 0)
    assert.equal(getDailyChecklistStatus(day2Loaded).completedCount, 0)

    const day2Res = recordDailyMissionProgress(day2Loaded, { missionType: 'landmark' }, day2)
    assert.equal(day2Res.state.streakDays, 2)
    saveDailyStreak(day2Res.state, 'uid-alpha')

    // Skipping Day 3 resets streak when loading on Day 4
    const day4Loaded = loadDailyStreak('uid-alpha', day4)
    assert.equal(day4Loaded.streakDays, 0)
  } finally {
    restore()
  }
})
