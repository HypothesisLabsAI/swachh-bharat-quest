import { getCleanlinessTier } from '../data/cities'
import { rankLeaderboardEntries } from '../services/leaderboardService'

const MEDALS = ['🥇', '🥈', '🥉']

function LeaderboardPanel({
  entries,
  selectedCityId,
  onSelectCity,
  player,
  mode,
  pendingCount,
  isSyncing,
  syncMessage,
  onSyncBatch,
  onResetLocal,
}) {
  const rankedCities = rankLeaderboardEntries(entries)
  const isFirebase = mode === 'firebase'

  return (
    <section className="rounded-3xl border border-saffron/35 bg-white/95 p-6 shadow-lg">
      {/* Header & mode status */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-extrabold text-emerald-india">
              National City Leaderboard
            </h2>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                isFirebase
                  ? 'bg-emerald-india/10 text-emerald-india'
                  : 'bg-saffron/20 text-saffron-deep'
              }`}
            >
              {isFirebase ? 'Live · Firebase' : 'Preview · Local Mode'}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-ink/65">
            Single-document leaderboard (1 read) · Signed in as{' '}
            <span className="font-semibold text-ink">
              {player?.label || 'Connecting...'}
            </span>
          </p>
        </div>

        {/* Batched write controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={pendingCount === 0 || isSyncing}
            onClick={onSyncBatch}
            className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
              pendingCount > 0 && !isSyncing
                ? 'cursor-pointer bg-emerald-india text-white shadow-sm hover:bg-emerald-soft'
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
              className="cursor-pointer rounded-full border border-cream-warm bg-cream px-3 py-2 text-xs font-semibold text-ink/70 transition-colors hover:border-saffron hover:text-ink"
            >
              Reset Board
            </button>
          )}
        </div>
      </div>

      {/* Sync status / tip banner */}
      {(syncMessage || pendingCount > 0) && (
        <div className="mt-3 rounded-2xl border border-cream-warm bg-cream/80 px-4 py-2.5 text-xs text-ink/80">
          {syncMessage ? (
            <span className="font-semibold text-emerald-india">{syncMessage}</span>
          ) : (
            <span>
              <strong className="text-saffron-deep">
                {pendingCount} mission{pendingCount === 1 ? '' : 's'} queued
              </strong>{' '}
              — click <strong>Sync Batch</strong> to flush everything in 1 atomic
              write (saves Firebase Spark Plan quota).
            </span>
          )}
        </div>
      )}

      {/* Ranked city rows */}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead>
            <tr className="border-b border-cream-warm text-[11px] font-bold uppercase tracking-wider text-ink/55">
              <th className="py-2 pr-3">Rank</th>
              <th className="py-2 px-3">City</th>
              <th className="py-2 px-3">Level</th>
              <th className="py-2 px-3">Cleanliness</th>
              <th className="py-2 px-3 text-center">Missions</th>
              <th className="py-2 pl-3 text-center">Landmarks</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cream-warm/70">
            {rankedCities.map((entry, index) => {
              const tier = getCleanlinessTier(entry.cleanlinessScore)
              const isSelected = entry.id === selectedCityId
              const medal = MEDALS[index] || `#${index + 1}`

              return (
                <tr
                  key={entry.id}
                  onClick={() => onSelectCity(entry.id)}
                  className={`cursor-pointer transition-colors ${
                    isSelected ? 'bg-emerald-india/8' : 'hover:bg-cream/80'
                  }`}
                >
                  <td className="py-3 pr-3 font-extrabold text-ink">
                    <span className="text-base">{medal}</span>
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-bold text-ink">{entry.name}</div>
                    <div className="text-[11px] text-ink/60">{entry.state}</div>
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${tier.bgClass} ${tier.textClass}`}
                    >
                      L{tier.level} · {tier.label}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2">
                      <span className="w-8 font-extrabold text-ink">
                        {entry.cleanlinessScore}
                      </span>
                      <div className="h-2 w-24 overflow-hidden rounded-full bg-cream-warm">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${tier.barClass}`}
                          style={{ width: `${entry.cleanlinessScore}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-center font-semibold text-ink/80">
                    {entry.missionsCompleted}
                  </td>
                  <td className="py-3 pl-3 text-center font-semibold text-emerald-india">
                    {entry.landmarksRestored}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Free-tier note for contributors */}
      <p className="mt-4 text-[11px] text-ink/55">
        {isFirebase
          ? 'Connected to Firestore (leaderboards/national). All reads share one document to stay within the free Spark Plan.'
          : 'Running in local preview mode. Copy .env.example to .env.local with your free Firebase Spark Plan keys to enable live cloud sync.'}
      </p>
    </section>
  )
}

export default LeaderboardPanel
