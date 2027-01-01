import test from 'node:test'
import assert from 'node:assert/strict'
import { buildScorecardModel } from '../src/utils/scorecardCanvas.js'

test('buildScorecardModel strips PII, clamps stats, and sanitizes filename', () => {
  const model = buildScorecardModel({
    city: {
      id: 'Jaipur / Pink City!',
      name: 'Jaipur\u0007',
      state: 'Rajasthan',
      nickname: 'Pink City',
      stats: {
        cleanlinessScore: 140,
        wasteSegregationRate: -12,
        waterConservationScore: 72.6,
        publicParticipation: 88,
      },
      kaleshBestScore: 650,
      kachraGaadiBestScore: 14,
      nalaBlitzBestCleared: 7,
      civicBestScore: 9,
      // Attempt injecting private fields; must never appear in model
      fullName: 'Secret Name',
      email: 'secret@example.com',
      passwordHash: 'abc',
    },
    rankedCities: [
      { id: 'Jaipur / Pink City!', name: 'Jaipur', cleanlinessScore: 100, citizenPoints: 500 },
    ],
    level: 99,
    maxLevel: 50,
    stars: 9,
    streakDays: -3,
    userId: 'Studio_QA!@#',
  })

  assert.equal(model.cleanlinessScore, 100)
  assert.equal(model.wasteSegregationRate, 0)
  assert.equal(model.waterConservationScore, 73)
  assert.equal(model.level, 50)
  assert.equal(model.stars, 3)
  assert.equal(model.streakDays, 0)
  assert.equal(model.handle, '@studio_qa')
  assert.equal(model.filename, 'swachh-jaipur-pink-city-scorecard.png')
  assert.equal(model.highScores[4].value, '4/4')
  assert.equal(model.highScores[5].value, '5/5')

  const serialized = JSON.stringify(model)
  assert.equal(serialized.includes('Secret Name'), false)
  assert.equal(serialized.includes('secret@example.com'), false)
  assert.equal(serialized.includes('passwordHash'), false)
})

test('buildScorecardModel computes #1 lead, challenger gap, and 0-pt tie lines', () => {
  const rankedLead = [
    { id: 'jaipur', name: 'Jaipur', cleanlinessScore: 86, citizenPoints: 200 },
    { id: 'indore', name: 'Indore', cleanlinessScore: 70, citizenPoints: 100 },
  ]
  const leaderModel = buildScorecardModel({
    city: { id: 'jaipur', name: 'Jaipur' },
    rankedCities: rankedLead,
  })
  assert.equal(leaderModel.rank, 1)
  assert.equal(leaderModel.rivalryLine, 'Defending #1 — leads #2 Indore by +260 pts')

  const challengerModel = buildScorecardModel({
    city: { id: 'indore', name: 'Indore' },
    rankedCities: rankedLead,
  })
  assert.equal(challengerModel.rank, 2)
  assert.equal(challengerModel.rivalryLine, 'Chasing #1 Jaipur (260 rank pts behind)')

  const tiedModel = buildScorecardModel({
    city: { id: 'pune', name: 'Pune' },
    rankedCities: [
      { id: 'jaipur', name: 'Jaipur', cleanlinessScore: 80, citizenPoints: 100 },
      { id: 'pune', name: 'Pune', cleanlinessScore: 80, citizenPoints: 100 },
    ],
  })
  assert.equal(tiedModel.rivalryLine, 'Tied with #1 Jaipur — 1 win overtakes!')
})

test('buildScorecardModel derives Daily Streak badge tiers cleanly', () => {
  assert.equal(buildScorecardModel({ city: { id: 'jaipur' }, streakDays: 0 }).streakBadge, '')
  assert.equal(
    buildScorecardModel({ city: { id: 'jaipur' }, streakDays: 1 }).streakBadge,
    '🔥 1d ACTIVE STREAK',
  )
  assert.equal(
    buildScorecardModel({ city: { id: 'jaipur' }, streakDays: 4 }).streakBadge,
    '🔥 4d STREAK CHAMPION',
  )
  assert.equal(
    buildScorecardModel({ city: { id: 'jaipur' }, streakDays: 10 }).streakBadge,
    '🔥 10d STREAK LEGEND',
  )
})
