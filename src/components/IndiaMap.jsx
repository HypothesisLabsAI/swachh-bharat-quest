import 'leaflet/dist/leaflet.css'
import { MapContainer, TileLayer, CircleMarker, Tooltip } from 'react-leaflet'
import { CLEANLINESS_LEVELS, getCleanlinessTier } from '../data/cities'

// Geographic center of India [latitude, longitude]
const INDIA_CENTER = [22.5, 79.0]

// Rough bounding box so users stay focused around India while panning
const INDIA_BOUNDS = [
  [5.0, 65.0],
  [38.0, 99.0],
]

function IndiaMap({ cities, selectedCityId, onSelectCity }) {
  return (
    <div className="relative h-[380px] lg:h-[430px] w-full overflow-hidden rounded-3xl border border-saffron/30 bg-white shadow-lg">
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
        {/* Free OpenStreetMap tiles — no API key required */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {cities.map((city) => {
          const tier = getCleanlinessTier(city.stats.cleanlinessScore)
          const isSelected = city.id === selectedCityId

          return (
            <CircleMarker
              key={city.id}
              center={city.coordinates}
              radius={isSelected ? 15 : 11}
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
                    Score:{' '}
                    <span className="font-semibold">
                      {city.stats.cleanlinessScore}/100
                    </span>
                  </div>
                  <div className="font-semibold" style={{ color: tier.color }}>
                    Level {tier.level}: {tier.label}
                  </div>
                </div>
              </Tooltip>
            </CircleMarker>
          )
        })}
      </MapContainer>

      {/* 5-Level color-coded cleanliness legend */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] max-w-[92%] rounded-2xl border border-cream-warm bg-white/95 px-3 py-2 shadow-md backdrop-blur-sm">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-ink/60">
          5 Cleanliness Levels
        </p>
        <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-[11px] font-medium text-ink/80">
          {CLEANLINESS_LEVELS.map((lvl) => (
            <span key={lvl.level} className="flex items-center gap-1">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: lvl.color }}
              />
              L{lvl.level} {lvl.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

export default IndiaMap
