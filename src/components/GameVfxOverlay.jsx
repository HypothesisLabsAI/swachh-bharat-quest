import { useMemo } from 'react'

const CONFETTI_COLORS = ['#FF9933', '#046A38', '#FBBF24', '#0284C7', '#10B981', '#DC2626']

// Pure CSS/SVG VFX layer floating above the game (never blocks clicks).
function GameVfxOverlay({ popups, confettiBurstId, banner }) {
  const confettiPieces = useMemo(() => {
    if (!confettiBurstId) return []
    return Array.from({ length: 28 }, (_, i) => {
      const left = 12 + ((i * 73) % 76)
      const dx = (i % 2 === 0 ? 1 : -1) * (35 + ((i * 19) % 110))
      const delay = (i % 7) * 0.04
      const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length]
      return { id: `${confettiBurstId}-${i}`, left, dx, delay, color }
    })
  }, [confettiBurstId])

  return (
    <div className="pointer-events-none fixed inset-0 z-[900] overflow-hidden">
      {/* Confetti celebration burst */}
      {confettiBurstId > 0 &&
        confettiPieces.map((piece) => (
          <span
            key={piece.id}
            className="sbq-confetti absolute top-16 h-3 w-2 rounded-xs"
            style={{
              left: `${piece.left}%`,
              backgroundColor: piece.color,
              '--sbq-dx': `${piece.dx}px`,
              animationDelay: `${piece.delay}s`,
            }}
          />
        ))}

      {/* Level-up / Landmark victory banner */}
      {banner && (
        <div
          key={banner.id}
          className="sbq-pop-in absolute top-20 left-1/2 rounded-3xl border-2 border-saffron bg-emerald-india px-6 py-3 text-center text-white shadow-2xl"
        >
          <p className="text-[11px] font-black uppercase tracking-widest text-saffron">
            {banner.subtitle}
          </p>
          <p className="text-lg font-black sm:text-xl">{banner.title}</p>
        </div>
      )}

      {/* Floating score & desi quip popups */}
      {popups.map((popup) => (
        <div
          key={popup.id}
          className={`sbq-float-up absolute left-1/2 rounded-full border px-4 py-1.5 text-sm font-black shadow-lg ${
            popup.tone === 'bad'
              ? 'border-red-300 bg-red-600 text-white'
              : popup.tone === 'horn'
                ? 'border-amber-300 bg-saffron text-ink'
                : 'border-emerald-300 bg-emerald-india text-white'
          }`}
          style={{ top: popup.top || '34%' }}
        >
          {popup.text}
        </div>
      ))}
    </div>
  )
}

export default GameVfxOverlay
