import test from 'node:test'
import assert from 'node:assert/strict'
import { getCumulativeXpForLevel } from '../src/engine/progressionEngine.js'
import {
  KACHRA_GAADI_ITEMS,
  NALA_BLITZ_DRAINS,
  applyCivicRapidFireResult,
  applyKachraGaadiResult,
  applyKaleshRaceResult,
  applyLandmarkDefenseResult,
  applyNalaBlitzResult,
  applyTrafficPatrolResult,
  buildCityShareText,
  clampScore,
  clearSavedCityStates,
  getCityStars,
  getMayorRank,
  hydrateCityStatesFromLeaderboard,
  loadSavedCityStates,
  resetCityState,
  saveCityStates,
} from '../src/engine/cleanlinessEngine.js'

function makeSampleCity(cleanlinessScore = 58) {
  return resetCityState({
    id: 'jaipur',
    name: 'Jaipur',
    state: 'Rajasthan',
    nickname: 'The Pink City',
    coordinates: [26.91, 75.79],
    stats: {
      population: 3100000,
      cleanlinessScore,
      wasteSegregationRate: 52,
      waterConservationScore: 44,
      publicParticipation: 60,
    },
    landmark: {
      id: 'hawa-mahal',
      name: 'Hawa Mahal Promenade',
      description: 'Historic rose-sandstone landmark.',
    },
  })
}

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

test('item/drain game data pools meet expected sizes and clampScore bounds 0..100', () => {
  assert.equal(KACHRA_GAADI_ITEMS.length, 16)
  assert.equal(NALA_BLITZ_DRAINS.length, 4)
  assert.equal(clampScore(-12), 0)
  assert.equal(clampScore(130), 100)
  assert.equal(clampScore(64.4), 64)
})

test('zero-score / flooded / failed results never mark games completed or inflate stats', () => {
  const base = makeSampleCity(58)

  const kaleshFail = applyKaleshRaceResult(base, {
    wonRace: false,
    score: 0,
    bagsCollected: 0,
    challansLanded: 0,
    timeSeconds: 40,
  })
  assert.equal(kaleshFail.kaleshCompleted, false)
  assert.equal(kaleshFail.stats.cleanlinessScore, 58)

  const trafficFail = applyTrafficPatrolResult(base, {
    score: 0,
    challans: 0,
    violations: 3,
    reachedGoal: false,
  })
  assert.equal(trafficFail.trafficCompleted, false)

  const landmarkFail = applyLandmarkDefenseResult(base, { won: false, score: 0, blasted: 0 })
  assert.equal(landmarkFail.defenseCompleted, false)

  const kachraFail = applyKachraGaadiResult(base, { correctCount: 0, misses: 4, score: 0 })
  assert.equal(kachraFail.kachraGaadiCompleted, false)

  const nalaFlood = applyNalaBlitzResult(base, {
    clearedCount: 4,
    totalDrains: 4,
    blasts: 20,
    streetFlooded: true,
  })
  assert.equal(nalaFlood.nalaBlitzCompleted, false)

  const civicFail = applyCivicRapidFireResult(base, { correctCount: 0, total: 5 })
  assert.equal(civicFail.civicCompleted, false)
})

test('all 6 mini-game evaluators reward valid runs, track best scores, and compute stars/ranks', () => {
  let city = makeSampleCity(70)
  assert.equal(getCityStars(city), 0)

  city = applyKaleshRaceResult(city, {
    wonRace: true,
    score: 820,
    bagsCollected: 6,
    challansLanded: 2,
    timeSeconds: 29.4,
  })
  assert.equal(city.kaleshCompleted, true)
  assert.equal(city.kaleshBestScore, 820)
  assert.equal(city.kaleshWins, 1)
  assert.equal(getCityStars(city), 1)

  city = applyTrafficPatrolResult(city, {
    score: 410,
    challans: 3,
    violations: 0,
    reachedGoal: true,
  })
  assert.equal(city.trafficCompleted, true)
  assert.equal(city.trafficBestScore, 410)

  city = applyLandmarkDefenseResult(city, { won: true, score: 560, blasted: 14 })
  assert.equal(city.defenseCompleted, true)
  assert.equal(city.landmarkRestored, true)
  assert.equal(getCityStars(city), 2)

  city = applyKachraGaadiResult(city, { correctCount: 7, misses: 0, score: 260, totalItems: 8 })
  assert.equal(city.kachraGaadiCompleted, true)
  assert.equal(city.kachraGaadiBestScore, 7)

  city = applyNalaBlitzResult(city, { clearedCount: 4, totalDrains: 4, blasts: 19, streetFlooded: false })
  assert.equal(city.nalaBlitzCompleted, true)
  assert.equal(city.nalaBlitzBestCleared, 4)
  assert.equal(getCityStars(city), 3)

  city = applyCivicRapidFireResult(city, { correctCount: 5, total: 5 })
  assert.equal(city.civicCompleted, true)
  assert.equal(city.civicBestScore, 5)
  assert.ok(city.stats.cleanlinessScore <= 100)

  assert.equal(getMayorRank({ level: 1, cityStars: 0 }).title, 'Galli Volunteer')
  assert.equal(getMayorRank({ level: 12, cityStars: 1 }).title, 'Ward Captain')
  assert.equal(getMayorRank({ level: 25 }).title, 'City Commissioner')
  assert.equal(getMayorRank({ level: 35 }).title, 'State Swachh Hero')
  assert.equal(getMayorRank({ level: 45 }).title, 'Swachh Bharat Legend')
})

test('scoped city state persistence isolates accounts and buildCityShareText stays <= 240 chars', () => {
  const restore = installMemoryStorage()
  try {
    const c1 = applyKaleshRaceResult(makeSampleCity(60), { wonRace: true, score: 500 })
    saveCityStates({ jaipur: c1 }, 'user-1')

    assert.deepEqual(loadSavedCityStates('guest'), {})
    assert.equal(loadSavedCityStates('user-1').jaipur.kaleshBestScore, 500)

    clearSavedCityStates('user-1')
    assert.deepEqual(loadSavedCityStates('user-1'), {})
  } finally {
    restore()
  }

  const text = buildCityShareText({
    cityId: 'jaipur',
    cityName: 'Jaipur\u0007',
    level: 14,
    maxLevel: 50,
    cleanlinessScore: 84,
    userId: 'clean_hero!',
    rankedCities: [
      { id: 'indore', name: 'Indore' },
      { id: 'jaipur', name: 'Jaipur' },
    ],
  })
  assert.ok(text.length <= 240)
  assert.match(text, /@clean_hero/)
  assert.match(text, /#2/)
  assert.match(text, /#1 Indore/)
  assert.ok(!text.includes('\u0007'))
})

test('hydrateCityStatesFromLeaderboard upgrades higher server stats without ever regressing higher local progress', () => {
  const lowLocal = makeSampleCity(52)
  const level10Xp = getCumulativeXpForLevel(10)
  const highLocal = {
    ...makeSampleCity(91),
    level: 10,
    totalXp: level10Xp,
    stats: { ...makeSampleCity(91).stats, cleanlinessScore: 91 },
  }

  const highLocalMap = { jaipur: highLocal }
  const unchanged = hydrateCityStatesFromLeaderboard(
    highLocalMap,
    { jaipur: { id: 'jaipur', level: 3, cleanlinessScore: 45 } },
  )
  assert.equal(unchanged, highLocalMap)
  assert.equal(unchanged.jaipur.level, 10)
  assert.equal(unchanged.jaipur.stats.cleanlinessScore, 91)

  const upgraded = hydrateCityStatesFromLeaderboard(
    { jaipur: lowLocal },
    { jaipur: { id: 'jaipur', level: 7, cleanlinessScore: 84 } },
  )
  assert.equal(upgraded.jaipur.level, 7)
  assert.equal(upgraded.jaipur.stats.cleanlinessScore, 84)
  assert.ok(upgraded.jaipur.totalXp > lowLocal.totalXp)
})
