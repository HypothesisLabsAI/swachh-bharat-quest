import { useState } from 'react'
import { getCleanlinessTier } from '../data/cities'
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

  const rankedCities = rankLeaderboardEntries(entries)
  const rankedUsers = rankUserEntries(users, gameFilter)
  const isFirebase = mode === 'firebase'

  return (
    <section className="rounded-3xl border-[3px] border-ink bg-white p-5 shadow-[5px_5px_0_#1F2A24] sm:p-6">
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
                  : 'bg-saffron/20 text-saffron-deep'
              }`}
            >
              {isFirebase ? 'Live · Firebase' : 'Local Preview'}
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
            onClick={onSyncBatch}
            className={`rounded-xl border-2 border-ink px-4 py-1.5 text-xs font-black transition-transform ${
              pendingCount > 0 && !isSyncing
                ? 'cursor-pointer bg-emerald-india text-white shadow-[2px_2px_0_#111] hover:-translate-y-0.5'
                : 'cursor-not-allowed bg-cream-warm text-ink/45'
            }`}
          >
            {isSyncing
              ? 'Syncing...'
              : pendingCount > 0
                ? `Sync Batch (${pendingCount})`
                : 'All Synced'}
          </button>

          {!isFirebase && (
            <button
              type="button"
              onClick={onResetLocal}
              className="cursor-pointer rounded-xl border-2 border-ink bg-cream px-3 py-1.5 text-xs font-bold text-ink hover:bg-saffron"
            >
              Reset
            </button>
          )}
        </div>
      </div>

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
          ) : (
            <span>
              <strong className="text-saffron-deep">
                {pendingCount} game{pendingCount === 1 ? '' : 's'} queued
              </strong>{' '}
              — click <strong>Sync Batch</strong> to update both City &amp; User rankings in 1 write.
            </span>
          )}
        </div>
      )}

      {boardTab === 'cities' && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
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
                      <div className="font-black text-ink">{entry.name}</div>
                      <div className="text-[11px] text-ink/60">{entry.state}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-black ${tier.bgClass} ${tier.textClass}`}>
                        L{entry.level || tier.level}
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
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead>
                  <tr className="border-b-2 border-ink/15 text-[11px] font-black uppercase tracking-wider text-ink/55">
                    <th className="py-2 pr-3">Rank</th>
                    <th className="py-2 px-3">Citizen</th>
                    <th className="py-2 px-3">Home City</th>
                    <th className="py-2 px-3 text-center">Score</th>
                    <th className="py-2 pl-3 text-center">Games</th>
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
                        <div className="text-[11px] text-ink/60">{u.fullName}</div>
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
          )}
        </div>
      )}
    </section>
  )
}

export default LeaderboardPanel
