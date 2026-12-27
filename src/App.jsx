// Welcome screen for Swachh Bharat Quest.
// Later, this file will connect your city map, stats panel, and civic dilemmas.

function App() {
  return (
    <div className="min-h-screen bg-cream flex flex-col">
      {/* Decorative top accent bar in warm Indian tricolor tones */}
      <div className="h-2 w-full bg-gradient-to-r from-saffron via-cream-warm to-emerald-india" />

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-xl rounded-3xl bg-white/90 border border-saffron/30 shadow-lg p-8 sm:p-12 text-center">
          {/* Small badge */}
          <span className="inline-block rounded-full bg-emerald-india/10 text-emerald-india text-xs font-semibold tracking-wider uppercase px-4 py-1.5 mb-6">
            Civic Cleanliness Game
          </span>

          {/* Main title */}
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-emerald-india mb-4">
            Swachh Bharat{' '}
            <span className="text-saffron-deep">Quest</span>
          </h1>

          {/* Short welcome message */}
          <p className="text-base sm:text-lg text-ink/80 leading-relaxed mb-8">
            Guide Indian cities through real-world cleanliness challenges,
            balance budgets and citizen trust, and build a greener tomorrow.
          </p>

          {/* Warm saffron-to-emerald divider */}
          <div className="mx-auto mb-8 h-1 w-24 rounded-full bg-gradient-to-r from-saffron to-emerald-india" />

          {/* Starter info box */}
          <div className="rounded-2xl bg-cream border border-cream-warm p-5 text-sm text-ink/80">
            <p className="font-semibold text-emerald-india mb-1">
              Project ready to build!
            </p>
            <p>
              First city data loaded: <span className="font-medium">Jaipur</span>.
              The interactive map and dilemma gameplay will come next.
            </p>
          </div>
        </div>
      </main>

      <footer className="py-5 text-center text-xs text-ink/60">
        Built with React, Vite &amp; Tailwind CSS
      </footer>
    </div>
  )
}

export default App
