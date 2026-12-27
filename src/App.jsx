import { useState } from 'react'
import { CITIES } from './data/cities'
import {
  applyDilemmaChoice,
  applyKachraGaadiResult,
  createInitialCityStates,
  resetCityState,
  restoreLandmark,
} from './engine/cleanlinessEngine'
import IndiaMap from './components/IndiaMap'
import CityStatsPanel from './components/CityStatsPanel'
import DilemmaCard from './components/DilemmaCard'
import LandmarkRestoration from './components/LandmarkRestoration'
import KachraGaadiQuest from './components/KachraGaadiQuest'

const QUEST_TABS = [
  { id: 'dilemma', label: 'Ward Dilemma' },
  { id: 'landmark', label: 'Landmark' },
  { id: 'kachra', label: '7 AM Kachra Gaadi' },
]

function App() {
  // Store mutable stats per city so progress persists as you switch cities.
  const [cityStates, setCityStates] = useState(() =>
    createInitialCityStates(CITIES),
  )
  // Default to Jaipur so the stats panel and quests load immediately.
  const [selectedCityId, setSelectedCityId] = useState('jaipur')
  const [activeTab, setActiveTab] = useState('dilemma')

  const liveCities = CITIES.map((city) => cityStates[city.id] || city)
  const selectedCity = cityStates[selectedCityId] || liveCities[0] || null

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

  function handleRestoreLandmark(cityId) {
    setCityStates((prev) => {
      const currentCity = prev[cityId]
      if (!currentCity) return prev
      return {
        ...prev,
        [cityId]: restoreLandmark(currentCity),
      }
    })
  }

  function handleKachraGaadiComplete(cityId, result) {
    setCityStates((prev) => {
      const currentCity = prev[cityId]
      if (!currentCity) return prev
      return {
        ...prev,
        [cityId]: applyKachraGaadiResult(currentCity, result),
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

  function isTabCompleted(tabId) {
    if (!selectedCity) return false
    if (tabId === 'dilemma') {
      return (selectedCity.completedDilemmaIds?.length || 0) > 0
    }
    if (tabId === 'landmark') return Boolean(selectedCity.landmarkRestored)
    if (tabId === 'kachra') return Boolean(selectedCity.kachraGaadiCompleted)
    return false
  }

  return (
    <div className="min-h-screen bg-cream flex flex-col">
      {/* Decorative top accent bar in warm Indian tricolor tones */}
      <div className="h-2 w-full bg-gradient-to-r from-saffron via-cream-warm to-emerald-india" />

      {/* Header bar */}
      <header className="mx-auto w-full max-w-6xl px-4 sm:px-6 pt-5 pb-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <span className="inline-block rounded-full bg-emerald-india/10 text-emerald-india text-[11px] font-semibold tracking-wider uppercase px-3 py-1 mb-2">
            5-Level Civic Strategy Game
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-emerald-india">
            Swachh Bharat <span className="text-saffron-deep">Quest</span>
          </h1>
        </div>
        <p className="text-sm text-ink/75 max-w-md sm:text-right">
          Raise cities to Level 5 by solving Ward Dilemmas, restoring
          landmarks, and running the 7 AM Kachra Gaadi!
        </p>
      </header>

      {/* Main layout: India map + tabbed quests on left, 5-level stats panel on right */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-2 flex flex-col gap-4">
            <IndiaMap
              cities={liveCities}
              selectedCityId={selectedCity?.id}
              onSelectCity={setSelectedCityId}
            />

            {/* Quest switcher tabs */}
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="City Quests">
              {QUEST_TABS.map((tab) => {
                const isActive = activeTab === tab.id
                const done = isTabCompleted(tab.id)
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`cursor-pointer rounded-full border px-4 py-2 text-xs font-bold transition-colors ${
                      isActive
                        ? 'border-emerald-india bg-emerald-india text-white shadow-sm'
                        : 'border-cream-warm bg-white text-ink/80 hover:border-saffron'
                    }`}
                  >
                    {tab.label} {done ? '✓' : ''}
                  </button>
                )
              })}
            </div>

            {/* Active quest panel */}
            {activeTab === 'dilemma' && (
              <DilemmaCard
                city={selectedCity}
                onChoose={handleDilemmaChoice}
                onResetCity={handleResetCity}
              />
            )}
            {activeTab === 'landmark' && (
              <LandmarkRestoration
                city={selectedCity}
                onRestoreLandmark={handleRestoreLandmark}
              />
            )}
            {activeTab === 'kachra' && (
              <KachraGaadiQuest
                key={selectedCity?.id}
                city={selectedCity}
                onComplete={handleKachraGaadiComplete}
              />
            )}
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
