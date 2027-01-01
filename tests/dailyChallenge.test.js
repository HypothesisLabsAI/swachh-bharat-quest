import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildDailyEmojiGrid,
  buildDailyShareText,
  loadDailyTamashaResult,
  pickDailyScenarios,
  saveDailyTamashaResult,
  seededShuffle,
} from '../src/engine/dailyChallenge.js'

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

function makePool() {
  return Array.from({ length: 18 }, (_, idx) => ({
    id: idx,
    q: `Question ${idx}`,
    options: [
      { label: `Right ${idx}`, ok: true },
      { label: `Wrong A ${idx}`, ok: false },
      { label: `Wrong B ${idx}`, ok: false },
    ],
  }))
}

test('seededShuffle is deterministic without mutating input arrays', () => {
  const source = [1, 2, 3, 4, 5, 6, 7, 8]
  const copy = [...source]
  const runA = seededShuffle(source, '2026-12-28')
  const runB = seededShuffle(source, '2026-12-28')
  const runDiff = seededShuffle(source, '2026-12-29')

  assert.deepEqual(source, copy)
  assert.deepEqual(runA, runB)
  assert.notDeepEqual(runA, runDiff)
})

test('pickDailyScenarios gives identical 5-question decks + option order per date and differs across dates', () => {
  const pool = makePool()
  const day1A = pickDailyScenarios(pool, '2026-12-28', 5)
  const day1B = pickDailyScenarios(pool, '2026-12-28', 5)
  const day2 = pickDailyScenarios(pool, '2026-12-29', 5)

  assert.equal(day1A.length, 5)
  assert.deepEqual(day1A, day1B)
  assert.notDeepEqual(
    day1A.map((s) => s.id),
    day2.map((s) => s.id),
  )
})

test('buildDailyEmojiGrid & buildDailyShareText render spoiler-free share copy', () => {
  assert.equal(buildDailyEmojiGrid([true, false, true, true, true]), '🟩🟥🟩🟩🟩')
  assert.equal(buildDailyEmojiGrid([]), '')

  const text = buildDailyShareText({
    dateKey: '2026-12-28',
    cityName: 'Jaipur\u0007',
    results: [true, true, false, true, true],
    origin: 'https://swachh-bharat-quest.vercel.app/',
  })
  assert.match(text, /Swachh Tamasha 2026-12-28 · Jaipur 4\/5/)
  assert.match(text, /🟩🟩🟥🟩🟩/)
  assert.ok(!text.includes('\u0007'))
  assert.ok(!text.includes('Question'))
})

test('saveDailyTamashaResult & loadDailyTamashaResult scope per account and roll over cleanly by date', () => {
  const restore = installMemoryStorage()
  try {
    saveDailyTamashaResult('uid-one', '2026-12-28', {
      results: [true, true, true, false, true],
      score: 400,
      correct: 4,
      total: 5,
    })

    const loaded = loadDailyTamashaResult('uid-one', '2026-12-28')
    assert.equal(loaded.correct, 4)
    assert.deepEqual(loaded.results, [true, true, true, false, true])

    assert.equal(loadDailyTamashaResult('uid-one', '2026-12-29'), null)
    assert.equal(loadDailyTamashaResult('guest', '2026-12-28'), null)

    // Corrupted JSON and empty pool edge cases fail gracefully
    globalThis.localStorage.setItem('swachh-bharat-quest-daily-tamasha-v1:uid-one', '{bad-json')
    assert.equal(loadDailyTamashaResult('uid-one', '2026-12-28'), null)
    assert.deepEqual(pickDailyScenarios([], '2026-12-28', 5), [])
    assert.equal(pickDailyScenarios(makePool().slice(0, 2), '2026-12-28', 5).length, 2)
    const fallbackShare = buildDailyShareText({ dateKey: '2026-12-28', cityName: 'Indore', results: [], origin: '' })
    assert.equal(fallbackShare.includes('\n\n'), false)
    assert.match(fallbackShare, /https:\/\/swachh-bharat-quest\.vercel\.app\//)
  } finally {
    restore()
  }
})
