import 'leaflet/dist/leaflet.css'
import { useEffect } from 'react'
import { MapContainer, TileLayer, CircleMarker, Tooltip, useMap } from 'react-leaflet'
import { CLEANLINESS_LEVELS, getCleanlinessTier } from '../data/cities'
import { MAX_CITY_LEVEL, getLevelProgressFromXp } from '../engine/progressionEngine'

// Geographic center of India [latitude, longitude]
const INDIA_CENTER = [22.5, 79.0]

// Rough bounding box so users stay focused around India while panning
const INDIA_BOUNDS = [
  [5.0, 65.0],
  [38.0, 99.0],
]

// Automatically fits all cities cleanly inside the viewport on desktop & mobile!
function FitCitiesBounds({ cities }) {
  const map = useMap()
  const key = cities.map((c) => `${c.id}:${c.coordinates?.[0]},${c.coordinates?.[1]}`).join('|')

  useEffect(() => {
    const coords = cities
      .map((c) => c.coordinates)
      .filter((pt) => Array.isArray(pt) && pt.length === 2 && Number.isFinite(pt[0]) && Number.isFinite(pt[1]))
    if (!coords.length) return
    if (coords.length === 1) {
      map.setView(coords[0], 6, { animate: false })
      return
    }
    map.fitBounds(coords, {
      paddingTopLeft: [46, 36],
      paddingBottomRight: [28, 36],
      maxZoom: 6,
      animate: false,
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key])

  return null
}

function IndiaMap({ cities, selectedCityId, onSelectCity }) {
  return (
    <div className="overflow-hidden rounded-3xl border-[3px] border-ink bg-white shadow-[5px_5px_0_#1F2A24]">
      <div className="relative h-[340px] sm:h-[390px] lg:h-[430px] w-full">
        <MapContainer
          center={INDIA_CENTER}
          zoom={5}
          minZoom={4}
          maxZoom={11}
          maxBounds={INDIA_BOUNDS}
          maxBoundsViscosity={0.7}
          scrollWheelZoom={true}
          className="h-full w-full z-0"
        >
          <FitCitiesBounds cities={cities} />

          {/* Free OpenStreetMap tiles — no API key required */}
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {cities
            .filter(
              (city) =>
                Array.isArray(city.coordinates) &&
                city.coordinates.length === 2 &&
                Number.isFinite(city.coordinates[0]) &&
                Number.isFinite(city.coordinates[1]),
            )
            .map((city) => {
              const tier = getCleanlinessTier(city.stats.cleanlinessScore)
              const prog = getLevelProgressFromXp(city.totalXp || 0)
              const isSelected = city.id === selectedCityId

              return (
                <CircleMarker
                  key={city.id}
                  center={city.coordinates}
                  radius={isSelected ? 14 : 10}
                  pathOptions={{
                    color: isSelected ? '#1F2A24' : '#ffffff',
                    weight: isSelected ? 3.5 : 2.5,
                    fillColor: tier.color,
                    fillOpacity: isSelected ? 0.95 : 0.85,
                  }}
                  eventHandlers={{
                    click: () => onSelectCity(city.id),
                  }}
                >
                  <Tooltip direction="top" offset={[0, -10]} opacity={0.96}>
                    <div className="text-xs leading-snug">
                      <div className="font-bold text-ink">{city.name}</div>
                      <div>
                        Cleanliness:{' '}
                        <span className="font-semibold">
                          {city.stats.cleanlinessScore}%
                        </span>
                      </div>
                      <div className="font-semibold" style={{ color: prog.tier.color }}>
                        L{prog.level}/{MAX_CITY_LEVEL} · {prog.tier.label}
                      </div>
                    </div>
                  </Tooltip>
                </CircleMarker>
              )
            })}
        </MapContainer>
      </div>

      {/* Cleanliness color legend — sits BELOW the map so pins are never obscured on mobile or desktop */}
      <div className="border-t-2 border-ink/15 bg-cream px-3.5 py-2.5">
        <p className="mb-1 text-[10px] font-black uppercase tracking-wider text-ink/60">
          Map Pin Colors (Cleanliness Score)
        </p>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-bold text-ink/80">
          {CLEANLINESS_LEVELS.map((lvl) => (
            <span key={lvl.level} className="flex items-center gap-1">
              <span
                className="h-2.5 w-2.5 rounded-full border border-ink/20"
                style={{ backgroundColor: lvl.color }}
              />
              {lvl.min}–{lvl.max}% {lvl.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

export default IndiaMap
