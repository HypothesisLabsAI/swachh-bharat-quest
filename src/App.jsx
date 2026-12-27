import { useState } from 'react'
import { CITIES } from './data/cities'
import IndiaMap from './components/IndiaMap'
import CityStatsPanel from './components/CityStatsPanel'

function App() {
  // Default to Jaipur so the stats panel is populated on first load.
  const [selectedCityId, setSelectedCityId] = useState('jaipur')

  const selectedCity =
    CITIES.find((city) => city.id === selectedCityId) || CITIES[0] || null

  return (
    <div className="min-h-screen bg-cream flex flex-col">
      {/* Decorative top accent bar in warm Indian tricolor tones */}
      <div className="h-2 w-full bg-gradient-to-r from-saffron via-cream-warm to-emerald-india" />

      {/* Header bar */}
      <header className="mx-auto w-full max-w-6xl px-4 sm:px-6 pt-6 pb-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <span className="inline-block rounded-full bg-emerald-india/10 text-emerald-india text-[11px] font-semibold tracking-wider uppercase px-3 py-1 mb-2">
            Civic Strategy Map
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-emerald-india">
            Swachh Bharat <span className="text-saffron-deep">Quest</span>
          </h1>
        </div>
        <p className="text-sm text-ink/75 max-w-md sm:text-right">
          Click any color-coded city marker on the map to explore its
          cleanliness stats and upcoming civic dilemma.
        </p>
      </header>

      {/* Main layout: Interactive India map + City stats side panel */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-2">
            <IndiaMap
              cities={CITIES}
              selectedCityId={selectedCity?.id}
              onSelectCity={setSelectedCityId}
            />
          </div>
          <div className="lg:col-span-1">
            <CityStatsPanel
              cities={CITIES}
              selectedCity={selectedCity}
              onSelectCity={setSelectedCityId}
            />
          </div>
        </div>
      </main>

      <footer className="py-4 text-center text-xs text-ink/60 border-t border-cream-warm">
        Built with React, Vite, Tailwind CSS &amp; Leaflet · Map data © OpenStreetMap contributors
      </footer>
    </div>
  )
}

export default App
