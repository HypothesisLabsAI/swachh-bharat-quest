import { MAX_CITY_LEVEL, getLevelProgressFromXp } from '../engine/progressionEngine'
import { getCityStars, getMayorRank } from '../engine/cleanlinessEngine'

// Clean, focused top header — game-specific controls live inside each game!
function GameHudBar({
  totalStars,
  maxStars,
  selectedCity,
  soundEnabled,
  onToggleSound,
  onOpenSoundboard,
  sessionUser,
  onOpenAuth,
  onLogout,
  pendingCount = 0,
  isSyncing = false,
  onQuickSync,
  needsAuthForSync = false,
}) {
  const prog = getLevelProgressFromXp(selectedCity?.totalXp || 0)
  const selectedStars = getCityStars(selectedCity)
  const rank = getMayorRank({
    level: prog.level,
    cityStars: selectedStars,
    totalStars,
  })
  const showSingleCityStars = Boolean(sessionUser)

  return (
    <header className="sticky top-0 z-[500] border-b-[3px] border-ink bg-emerald-india text-white shadow-md">
      <div className="h-1.5 w-full bg-gradient-to-r from-saffron via-cream to-emerald-soft" />

      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2.5 px-3 py-2 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-ink bg-saffron text-lg shadow-[2px_2px_0_#111]">
            🇮🇳
          </div>
          <div className="leading-tight">
            <h1 className="text-base font-black tracking-tight sm:text-lg">
              Swachh Bharat <span className="text-saffron">Quest</span>
            </h1>
            <p className="text-[10px] font-bold text-cream/90">
              {rank.icon} {rank.title}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-black">
          <div
            className="rounded-full border-2 border-ink/30 bg-white/15 px-3 py-1"
            title={
              showSingleCityStars
                ? `${selectedCity?.name || 'Home City'} Stars (${selectedStars}/3) · National Total ${totalStars}/${maxStars}`
                : `Total Stars across all cities (${totalStars}/${maxStars})`
            }
          >
            ⭐ {showSingleCityStars ? `${selectedStars}/3` : `${totalStars}/${maxStars}`}
          </div>
          {selectedCity && (
            <div className="flex items-center gap-1.5 rounded-full border-2 border-ink/30 bg-white/15 px-2.5 py-1">
              <span className="max-w-[78px] truncate sm:max-w-none">{selectedCity.name}</span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-black text-emerald-india">
                L{prog.level}/{MAX_CITY_LEVEL}
              </span>
              <span className="hidden text-amber-300 sm:inline">
                {selectedCity.stats.cleanlinessScore}%
              </span>
            </div>
          )}

          {pendingCount > 0 && onQuickSync && (
            <button
              type="button"
              disabled={isSyncing}
              onClick={onQuickSync}
              title={
                pendingCount >= 20
                  ? `${pendingCount} games queued — batch approaching 25-event limit, click to sync!`
                  : needsAuthForSync
                    ? 'Sign in or register to sync queued scores'
                    : 'Click to sync queued games to leaderboard'
              }
              className={`cursor-pointer rounded-full border-2 border-ink px-2.5 py-1 text-[11px] font-black shadow-[2px_2px_0_#111] transition-transform hover:-translate-y-0.5 disabled:opacity-60 ${
                pendingCount >= 20
                  ? 'bg-orange-400 text-ink animate-pulse'
                  : 'bg-amber-200 text-ink hover:bg-amber-300'
              }`}
            >
              {isSyncing
                ? 'Syncing...'
                : pendingCount >= 20
                  ? `⚠️ Sync (${pendingCount})`
                  : `⬆️ Sync (${pendingCount})`}
            </button>
          )}

          {sessionUser ? (
            <div className="flex items-center gap-1.5 rounded-full border-2 border-ink bg-white px-2.5 py-1 text-[11px] font-black text-ink">
              <span>@{sessionUser.userId}</span>
              <button
                type="button"
                disabled={isSyncing}
                onClick={onLogout}
                className="cursor-pointer rounded-full bg-red-100 px-2 py-0.5 text-[10px] text-red-700 hover:bg-red-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Logout
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="cursor-pointer rounded-full border-2 border-ink bg-saffron px-3 py-1 text-xs font-black text-ink shadow-[2px_2px_0_#111] hover:bg-amber-300"
            >
              Login / Register
            </button>
          )}

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleSound}
              className="cursor-pointer rounded-full border-2 border-white/35 bg-white/15 px-2.5 py-1 text-xs font-bold text-white hover:bg-white/25 sm:px-3"
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            >
              {soundEnabled ? '🔊' : '🔇'}
              <span className="ml-1 hidden sm:inline">{soundEnabled ? 'Sound' : 'Muted'}</span>
            </button>
            {onOpenSoundboard && (
              <button
                type="button"
                onClick={onOpenSoundboard}
                className="cursor-pointer rounded-full border-2 border-white/35 bg-white/15 px-2.5 py-1 text-xs font-bold text-white hover:bg-white/25"
                aria-label="Open Desi Soundboard Mixer"
                title="Desi Soundboard & Custom Audio Mixer"
              >
                🎛️
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}

export default GameHudBar
