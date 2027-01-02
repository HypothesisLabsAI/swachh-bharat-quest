import { useEffect, useState } from 'react'
import { getCleanlinessTier } from '../data/cities'
import { getWeeklyCupInfo } from '../engine/dailyChallenge'
import {
  MAX_CITY_LEVEL,
  getLevelProgressFromXp,
  getStarterXpForScore,
  getTierForLevel,
} from '../engine/progressionEngine'
import { isFirebaseConfigured } from '../services/firebase'
import {
  rankLeaderboardEntries,
  rankUserEntries,
} from '../services/leaderboardService'

const MEDALS = ['🥇', '🥈', '🥉']

const GAME_FILTERS = [
  { id: 'all', label: 'All Games' },
  { id: 'swachh-kalesh', label: 'Galli Race 3D' },
  { id: 'traffic-patrol', label: 'Batti Tod Mat' },
  { id: 'landmark', label: 'Chappal & Challan' },
  { id: 'kachra-gaadi', label: 'Gaadiwala Aaya!' },
  { id: 'nala-blitz', label: 'Nala Safai Rush' },
  { id: 'civic-quiz', label: 'Swachh Tamasha' },
]

function LeaderboardPanel({
  entries,
  users = {},
  liveCities = [],
  selectedCityId,
  onSelectCity,
  sessionUser,
  onOpenAuth,
  mode,
  pendingCount,
  isSyncing,
  syncMessage,
  onSyncBatch,
  onResetLocal,
}) {
  const [boardTab, setBoardTab] = useState('cities')
  const [gameFilter, setGameFilter] = useState('all')
  const [confirmReset, setConfirmReset] = useState(false)

  const liveById = Object.fromEntries(liveCities.map((c) => [c.id, c]))
  const rankedCities = rankLeaderboardEntries(entries)
  const rankedUsers = rankUserEntries(users, gameFilter)
  const weeklyCup = getWeeklyCupInfo()
  const isFirebase = mode === 'firebase'
  const isCloudMode = isFirebase || isFirebaseConfigured

  const focusCityId = sessionUser?.cityId || selectedCityId
  const focusIdx = rankedCities.findIndex((c) => c.id === focusCityId)
  const combinedScore = (c) => (c?.cleanlinessScore || 0) * 10 + (c?.citizenPoints || 0)
  let rivalryBanner = null
  if (focusIdx > 0 && rankedCities[focusIdx - 1]) {
    const focus = rankedCities[focusIdx]
    const ahead = rankedCities[focusIdx - 1]
    const gap = Math.max(0, combinedScore(ahead) - combinedScore(focus))
    rivalryBanner = {
      tone: 'chase',
      text:
        gap === 0
          ? `⚔️ City Rivalry: ${focus.name} (#${focusIdx + 1}) is tied on rank pts with #${focusIdx} ${ahead.name} (behind on games) — 1 win overtakes!`
          : `⚔️ City Rivalry: ${focus.name} (#${focusIdx + 1}) trails #${focusIdx} ${ahead.name} by ${gap} rank pt${gap === 1 ? '' : 's'} — ${gap <= 150 ? '1 win closes the gap!' : 'rally your city!'}`,
    }
  } else if (focusIdx === 0 && rankedCities[1]) {
    const leader = rankedCities[0]
    const runnerUp = rankedCities[1]
    const lead = Math.max(0, combinedScore(leader) - combinedScore(runnerUp))
    rivalryBanner = {
      tone: 'lead',
      text: `👑 Defending #1: ${leader.name} leads #2 ${runnerUp.name} by +${lead} rank pts — keep your streak alive!`,
    }
  }

  useEffect(() => {
    if (!confirmReset) return undefined
    const timer = setTimeout(() => setConfirmReset(false), 4000)
    return () => clearTimeout(timer)
  }, [confirmReset])

  function getCityLevelInfo(entry) {
    const live = liveById[entry.id]
    const xp = live?.totalXp ?? getStarterXpForScore(entry.cleanlinessScore)
    const prog = getLevelProgressFromXp(xp)
    const resolvedLevel = Math.max(live?.level || 1, entry.level || 1, prog.level)
    return {
      level: resolvedLevel,
      tier: getTierForLevel(resolvedLevel),
    }
  }

  return (
    <section className="rounded-3xl border-[3px] border-ink bg-white p-4 shadow-[5px_5px_0_#1F2A24] sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-black text-emerald-india">
              Rankings &amp; Leaderboards
            </h2>
            <span
              className={`rounded-full border border-ink/20 px-2.5 py-0.5 text-[10px] font-black ${
                isFirebase
                  ? 'bg-emerald-india/10 text-emerald-india'
                  : 'bg-amber-200 text-ink'
              }`}
            >
              {isFirebase
                ? 'Live · Firebase'
                : isCloudMode
                  ? '⏳ Cloud Offline (Reconnecting...)'
                  : '⚠️ Browser-Only Local Preview'}
            </span>
          </div>
          <p className="mt-0.5 text-xs font-semibold text-ink/65">
            {sessionUser ? (
              <>
                Playing as <span className="font-black text-ink">@{sessionUser.userId}</span> ({sessionUser.cityName})
              </>
            ) : (
              <>
                Playing as Guest —{' '}
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="cursor-pointer font-black text-emerald-india underline"
                >
                  Login / Register
                </button>{' '}
                to rank your User ID!
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={pendingCount === 0 || isSyncing}
            onClick={isCloudMode && !sessionUser && pendingCount > 0 ? onOpenAuth : onSyncBatch}
            className={`rounded-xl border-2 border-ink px-4 py-1.5 text-xs font-black transition-transform ${
              pendingCount > 0 && !isSyncing
                ? isCloudMode && !sessionUser
                  ? 'cursor-pointer bg-saffron text-ink shadow-[2px_2px_0_#111] hover:-translate-y-0.5'
                  : 'cursor-pointer bg-emerald-india text-white shadow-[2px_2px_0_#111] hover:-translate-y-0.5'
                : 'cursor-not-allowed bg-cream-warm text-ink/45'
            }`}
          >
            {isSyncing
              ? 'Syncing...'
              : pendingCount > 0
                ? isCloudMode && !sessionUser
                  ? `Login to Sync (${pendingCount})`
                  : `Sync Batch (${pendingCount})`
                : 'All Synced'}
          </button>

          {!isCloudMode && (
            <button
              type="button"
              onClick={() => {
                if (!confirmReset) {
                  setConfirmReset(true)
                  return
                }
                setConfirmReset(false)
                onResetLocal()
              }}
              className={`cursor-pointer rounded-xl border-2 border-ink px-3 py-1.5 text-xs font-bold ${
                confirmReset
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : 'bg-cream text-ink hover:bg-saffron'
              }`}
            >
              {confirmReset ? 'Click Again to Confirm Reset' : 'Reset'}
            </button>
          )}
        </div>
      </div>

      {/* Prominent honest notice when running offline or in browser-only preview */}
      {!isFirebase && (
        <div className="mt-3 rounded-xl border-2 border-amber-400 bg-amber-50 px-3.5 py-2 text-[11px] font-bold text-ink/85">
          {isCloudMode ? (
            <>
              ⏳ <strong>Cloud Sync Offline:</strong> Showing cached rankings while reconnecting to
              Firebase. Your queued games remain saved locally and will sync once online.
            </>
          ) : (
            <>
              ℹ️ <strong>Local Preview Mode:</strong> Scores and accounts are stored{' '}
              <strong>only in this browser</strong> (not shared globally yet). Connect Firebase
              keys in <code className="rounded bg-amber-100 px-1">.env.local</code> for live
              multi-player India-wide rankings!
            </>
          )}
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setBoardTab('cities')}
          className={`cursor-pointer rounded-xl border-2 border-ink px-4 py-1.5 text-xs font-black uppercase ${
            boardTab === 'cities'
              ? 'bg-saffron text-ink shadow-[2px_2px_0_#111]'
              : 'bg-cream text-ink/75 hover:bg-amber-50'
          }`}
        >
          🏙️ City Rankings ({rankedCities.length})
        </button>
        <button
          type="button"
          onClick={() => setBoardTab('users')}
          className={`cursor-pointer rounded-xl border-2 border-ink px-4 py-1.5 text-xs font-black uppercase ${
            boardTab === 'users'
              ? 'bg-saffron text-ink shadow-[2px_2px_0_#111]'
              : 'bg-cream text-ink/75 hover:bg-amber-50'
          }`}
        >
          👤 Top Citizens ({Object.keys(users).length})
        </button>
      </div>

      {(syncMessage || pendingCount > 0) && (
        <div className="mt-3 rounded-xl border-2 border-ink/15 bg-cream px-3.5 py-2 text-xs font-semibold text-ink/80">
          {syncMessage ? (
            <span className="font-black text-emerald-india">{syncMessage}</span>
          ) : isCloudMode && !sessionUser ? (
            <span>
              <strong className="text-saffron-deep">
                {pendingCount} game{pendingCount === 1 ? '' : 's'} queued
              </strong>{' '}
              — click <strong>Login to Sync</strong> to publish safely under your registered User ID!
            </span>
          ) : (
            <span>
              <strong className="text-saffron-deep">
                {pendingCount} game{pendingCount === 1 ? '' : 's'} queued
              </strong>{' '}
              {pendingCount >= 20
                ? '— approaching 25-event batch size; sync now (auto-chunks safely)!'
                : '— click Sync Batch to update both City & User rankings cleanly.'}
            </span>
          )}
        </div>
      )}

      {boardTab === 'cities' && (
        <>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-ink/20 bg-gradient-to-r from-amber-100 via-cream to-emerald-50 px-3.5 py-2 text-[11px] font-black text-ink">
            <span>
              🏆 Weekly City Cup · <span className="text-emerald-india">{weeklyCup.cupId}</span>
              {rankedCities[0] ? ` · Top Overall: ${rankedCities[0].name}` : ''}
            </span>
            <span className="rounded-md border border-ink/20 bg-white px-2 py-0.5 text-[10px] font-black text-saffron-deep">
              Resets in {weeklyCup.countdownLabel}
            </span>
          </div>
          {rivalryBanner && (
            <div
              className={`mt-3 rounded-xl border-2 px-3.5 py-2 text-xs font-black ${
                rivalryBanner.tone === 'lead'
                  ? 'border-emerald-india bg-emerald-50 text-emerald-india'
                  : 'border-saffron bg-amber-50 text-ink'
              }`}
            >
              {rivalryBanner.text}
            </div>
          )}
          <p className="mt-2.5 text-[11px] font-bold text-ink/60">
            Ranking formula: <span className="font-black text-ink/80">Combined Score = (Cleanliness% × 10) + Citizen Pts</span>. Click any city to inspect it.
          </p>
          {/* Mobile card list (zero horizontal clipping on 390px screens!) */}
          <div className="mt-4 space-y-2 sm:hidden">
            {rankedCities.map((entry, index) => {
              const tier = getCleanlinessTier(entry.cleanlinessScore)
              const lvl = getCityLevelInfo(entry)
              const isSelected = entry.id === selectedCityId
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onSelectCity(entry.id)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-2xl border-2 p-3 text-left transition-colors ${
                    isSelected
                      ? 'border-ink bg-emerald-india/10 shadow-[2px_2px_0_#111]'
                      : 'border-ink/15 bg-cream/60'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="w-7 shrink-0 text-sm font-black">
                      {MEDALS[index] || `#${index + 1}`}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate font-black text-ink">{entry.name}</div>
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-ink/60">
                        <span className={`rounded-full px-1.5 py-0.5 font-black ${lvl.tier.bgClass} ${lvl.tier.textClass}`}>
                          L{lvl.level}/{MAX_CITY_LEVEL}
                        </span>
                        <span>{entry.missionsCompleted || 0} games</span>
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-sm font-black text-emerald-india">
                      {entry.citizenPoints || 0} pts
                    </div>
                    <div className="flex items-center justify-end gap-1.5">
                      <span className="text-[11px] font-black text-ink">{entry.cleanlinessScore}%</span>
                      <div className="h-1.5 w-12 overflow-hidden rounded-full bg-cream-warm">
                        <div className={`h-full ${tier.barClass}`} style={{ width: `${entry.cleanlinessScore}%` }} />
                      </div>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Desktop / Tablet Table */}
          <div className="mt-4 hidden overflow-x-auto sm:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b-2 border-ink/15 text-[11px] font-black uppercase tracking-wider text-ink/55">
                  <th className="py-2 pr-3">Rank</th>
                  <th className="py-2 px-3">City</th>
                  <th className="py-2 px-3">Level</th>
                  <th className="py-2 px-3">Cleanliness</th>
                  <th className="py-2 px-3 text-center">Citizen Pts</th>
                  <th className="py-2 pl-3 text-center">Games</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-warm/80">
                {rankedCities.map((entry, index) => {
                  const tier = getCleanlinessTier(entry.cleanlinessScore)
                  const lvl = getCityLevelInfo(entry)
                  const isSelected = entry.id === selectedCityId
                  return (
                    <tr
                      key={entry.id}
                      onClick={() => onSelectCity(entry.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-emerald-india/10' : 'hover:bg-cream'
                      }`}
                    >
                      <td className="py-2.5 pr-3 font-black">{MEDALS[index] || `#${index + 1}`}</td>
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            onSelectCity(entry.id)
                          }}
                          className="cursor-pointer text-left font-black text-ink hover:text-emerald-india focus-visible:outline-2 focus-visible:outline-saffron rounded"
                          aria-label={`Inspect ${entry.name}, rank ${index + 1}`}
                        >
                          {entry.name}
                        </button>
                        <div className="text-[11px] text-ink/60">{entry.state}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-black ${lvl.tier.bgClass} ${lvl.tier.textClass}`}>
                          L{lvl.level}/{MAX_CITY_LEVEL}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2">
                          <span className="w-9 font-black text-ink">{entry.cleanlinessScore}%</span>
                          <div className="h-2 w-24 overflow-hidden rounded-full border border-ink/20 bg-cream-warm">
                            <div className={`h-full ${tier.barClass}`} style={{ width: `${entry.cleanlinessScore}%` }} />
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-center font-black text-emerald-india">
                        {entry.citizenPoints || 0}
                      </td>
                      <td className="py-2.5 pl-3 text-center font-bold text-ink/75">
                        {entry.missionsCompleted || 0}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {boardTab === 'users' && (
        <div className="mt-4">
          <div className="mb-3 flex flex-wrap gap-1.5">
            {GAME_FILTERS.map((gf) => (
              <button
                key={gf.id}
                type="button"
                onClick={() => setGameFilter(gf.id)}
                className={`cursor-pointer rounded-full border px-2.5 py-1 text-[10px] font-black ${
                  gameFilter === gf.id
                    ? 'border-ink bg-emerald-india text-white'
                    : 'border-cream-warm bg-cream text-ink/75 hover:border-ink'
                }`}
              >
                {gf.label}
              </button>
            ))}
          </div>

          {rankedUsers.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-ink/25 bg-cream/60 p-6 text-center text-xs font-bold text-ink/70">
              No citizen scores recorded yet for this filter!{' '}
              {!sessionUser && (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="cursor-pointer font-black text-emerald-india underline"
                >
                  Register now
                </button>
              )}{' '}
              and sync a game to claim #1!
            </div>
          ) : (
            <>
              <div className="space-y-2 sm:hidden">
                {rankedUsers.map((u, index) => (
                  <div
                    key={u.userId}
                    className={`flex items-center justify-between gap-2 rounded-2xl border-2 p-3 ${
                      sessionUser?.userId === u.userId
                        ? 'border-ink bg-saffron/15'
                        : 'border-ink/15 bg-cream/60'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="w-7 shrink-0 text-sm font-black">
                        {MEDALS[index] || `#${index + 1}`}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-black text-ink">@{u.userId}</div>
                        <div className="truncate text-[10px] font-bold text-ink/60">
                          {u.cityName} · {u.gamesPlayed} games
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 text-sm font-black text-emerald-india">
                      {u.displayScore} pts
                    </span>
                  </div>
                ))}
              </div>

              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b-2 border-ink/15 text-[11px] font-black uppercase tracking-wider text-ink/55">
                      <th className="py-2 pr-3">Rank</th>
                      <th className="py-2 px-3">Citizen</th>
                      <th className="py-2 px-3">Home City</th>
                      <th className="py-2 px-3 text-center">
                        {gameFilter === 'all' ? 'Total Score' : 'Best Score'}
                      </th>
                      <th className="py-2 pl-3 text-center">Total Games</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cream-warm/80">
                    {rankedUsers.map((u, index) => (
                      <tr
                        key={u.userId}
                        className={sessionUser?.userId === u.userId ? 'bg-saffron/15' : 'hover:bg-cream'}
                      >
                        <td className="py-2.5 pr-3 font-black">{MEDALS[index] || `#${index + 1}`}</td>
                        <td className="py-2.5 px-3">
                          <div className="font-black text-ink">@{u.userId}</div>
                          <div className="text-[11px] text-ink/60">
                            {isFirebase ? 'Verified Citizen' : 'Local Citizen'}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-xs font-bold text-ink/80">
                          {u.cityName}
                        </td>
                        <td className="py-2.5 px-3 text-center font-black text-emerald-india">
                          {u.displayScore}
                        </td>
                        <td className="py-2.5 pl-3 text-center font-bold text-ink/75">
                          {u.gamesPlayed}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  )
}

export default LeaderboardPanel
