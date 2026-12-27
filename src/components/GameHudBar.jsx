import { MAX_CITY_LEVEL, getLevelProgressFromXp } from '../engine/progressionEngine'
import { getCityStars, getMayorRank } from '../engine/cleanlinessEngine'

// Clean, focused top header — game-specific controls live inside each game!
function GameHudBar({
  totalStars,
  maxStars,
  selectedCity,
  soundEnabled,
  onToggleSound,
  sessionUser,
  onOpenAuth,
  onLogout,
}) {
  const prog = getLevelProgressFromXp(selectedCity?.totalXp || 0)
  const selectedStars = getCityStars(selectedCity)
  const rank = getMayorRank({
    level: prog.level,
    cityStars: selectedStars,
    totalStars,
  })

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
          <div className="rounded-full border-2 border-ink/30 bg-white/15 px-3 py-1">
            ⭐ {totalStars}/{maxStars}
          </div>
          {selectedCity && (
            <div className="hidden sm:flex items-center gap-1.5 rounded-full border-2 border-ink/30 bg-white/15 px-3 py-1">
              <span>{selectedCity.name}</span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-black text-emerald-india">
                L{prog.level}/{MAX_CITY_LEVEL}
              </span>
              <span className="text-amber-300">
                {selectedCity.stats.cleanlinessScore}%
              </span>
            </div>
          )}

          {sessionUser ? (
            <div className="flex items-center gap-1.5 rounded-full border-2 border-ink bg-white px-2.5 py-1 text-[11px] font-black text-ink">
              <span>@{sessionUser.userId}</span>
              <button
                type="button"
                onClick={onLogout}
                className="cursor-pointer rounded-full bg-red-100 px-2 py-0.5 text-[10px] text-red-700 hover:bg-red-200"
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

          <button
            type="button"
            onClick={onToggleSound}
            className="cursor-pointer rounded-full border-2 border-white/35 bg-white/15 px-3 py-1 text-xs font-bold text-white hover:bg-white/25"
            aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
          >
            {soundEnabled ? '🔊 Sound' : '🔇 Muted'}
          </button>
        </div>
      </div>
    </header>
  )
}

export default GameHudBar
