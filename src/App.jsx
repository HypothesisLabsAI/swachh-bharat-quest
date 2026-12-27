import { useState } from 'react'
import { CITIES } from './data/cities'
import {
  applyDilemmaChoice,
  createInitialCityStates,
  resetCityState,
} from './engine/cleanlinessEngine'
import IndiaMap from './components/IndiaMap'
import CityStatsPanel from './components/CityStatsPanel'
import DilemmaCard from './components/DilemmaCard'

function App() {
  // Store mutable stats per city so progress persists as you switch cities.
  const [cityStates, setCityStates] = useState(() =>
    createInitialCityStates(CITIES),
  )
  // Default to Jaipur so the stats panel and dilemma card load immediately.
  const [selectedCityId, setSelectedCityId] = useState('jaipur')

  const liveCities = CITIES.map((city) => cityStates[city.id] || city)
  const selectedCity =
    cityStates[selectedCityId] || liveCities[0] || null

  function handleDilemmaChoice(cityId, dilemma, choice) {
    setCityStates((prev) => {
      const currentCity = prev[cityId]
      if (!currentCity) return prev
      return {
        ...prev,
        [cityId]: applyDilemmaChoice(currentCity, dilemma, choice),
      }
    })
  }

  function handleResetCity(cityId) {
    const originalCity = CITIES.find((city) => city.id === cityId)
    if (!originalCity) return
    setCityStates((prev) => ({
      ...prev,
      [cityId]: resetCityState(originalCity),
    }))
  }

  return (
    <div className="min-h-screen bg-cream flex flex-col">
      {/* Decorative top accent bar in warm Indian tricolor tones */}
      <div className="h-2 w-full bg-gradient-to-r from-saffron via-cream-warm to-emerald-india" />

      {/* Header bar */}
      <header className="mx-auto w-full max-w-6xl px-4 sm:px-6 pt-5 pb-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <span className="inline-block rounded-full bg-emerald-india/10 text-emerald-india text-[11px] font-semibold tracking-wider uppercase px-3 py-1 mb-2">
            Civic Strategy Map
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-emerald-india">
            Swachh Bharat <span className="text-saffron-deep">Quest</span>
          </h1>
        </div>
        <p className="text-sm text-ink/75 max-w-md sm:text-right">
          Pick a city on the map, make a Ward Panchayat decision, and watch
          Cleanliness, Civic Sense, and Budget update live.
        </p>
      </header>

      {/* Main layout: India map + Dilemma card on left, live stats panel on right */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-2 flex flex-col gap-6">
            <IndiaMap
              cities={liveCities}
              selectedCityId={selectedCity?.id}
              onSelectCity={setSelectedCityId}
            />
            <DilemmaCard
              city={selectedCity}
              onChoose={handleDilemmaChoice}
              onResetCity={handleResetCity}
            />
          </div>
          <div className="lg:col-span-1">
            <CityStatsPanel
              cities={liveCities}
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
