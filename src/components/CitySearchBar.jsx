import { useState } from 'react'
import { searchIndianCities, slugifyCity } from '../services/citySearchService'

function CitySearchBar({ existingCityIds, customCities, onAddCity, onSelectCity, onRemoveCustomCity }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [sourceLabel, setSourceLabel] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSearch(e) {
    e.preventDefault()
    const trimmed = query.trim()
    if (trimmed.length < 2) {
      setError('Type at least 2 letters of an Indian city or town.')
      return
    }

    setLoading(true)
    setError('')
    setResults([])

    try {
      const payload = await searchIndianCities(trimmed)
      setResults(payload.results)
      if (!payload.results.length) {
        setError(`No Indian city found matching "${trimmed}". Try another name!`)
      } else {
        setSourceLabel(
          payload.source === 'directory'
            ? 'Instant Directory'
            : payload.source === 'cache'
              ? 'Cached OSM Result'
              : 'OpenStreetMap Nominatim',
        )
      }
    } catch (err) {
      setError(err.message || 'Could not search right now. Try again.')
    } finally {
      setLoading(false)
    }
  }

  function handlePick(location) {
    onAddCity(location)
    setResults([])
    setQuery('')
    setSourceLabel('')
    setError('')
  }

  return (
    <section className="rounded-3xl border-[3px] border-ink bg-white p-4 shadow-[4px_4px_0_#1F2A24] sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-black uppercase tracking-tight text-ink sm:text-lg">
            🔎 Search &amp; Add Any Indian City
          </h2>
          <p className="text-xs font-medium text-ink/70">
            Creates a custom 6-zone city space, map pin &amp; unique 3D road!
            (Uses instant catalog + OpenStreetMap on submit.)
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex w-full gap-2 sm:w-auto">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. Surat, Mumbai, Shimla..."
            className="w-full min-w-[180px] rounded-xl border-2 border-ink bg-cream px-3 py-2 text-xs font-bold text-ink placeholder:text-ink/45 focus:outline-none focus:ring-2 focus:ring-saffron sm:w-56"
            aria-label="Search Indian city"
          />
          <button
            type="submit"
            disabled={loading}
            className="shrink-0 cursor-pointer rounded-xl border-2 border-ink bg-saffron px-4 py-2 text-xs font-black uppercase text-ink shadow-[2px_2px_0_#111] hover:bg-amber-400 disabled:opacity-60"
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </form>
      </div>

      {error && (
        <p className="mt-2.5 text-xs font-bold text-red-600">{error}</p>
      )}

      {/* Search results list */}
      {results.length > 0 && (
        <div className="mt-3 rounded-2xl border-2 border-ink/20 bg-cream/70 p-3">
          <div className="mb-2 flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-ink/55">
            <span>{results.length} Match{results.length === 1 ? '' : 'es'} Found</span>
            <span>{sourceLabel}</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((item) => {
              const slug = slugifyCity(item.name)
              const alreadyAdded = existingCityIds.has(slug)

              return (
                <button
                  key={`${item.name}-${item.lat}-${item.lng}`}
                  type="button"
                  onClick={() => handlePick(item)}
                  className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border-2 border-ink bg-white px-3 py-2 text-left shadow-[2px_2px_0_#111] transition-transform hover:-translate-y-0.5 hover:bg-emerald-50"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-black text-ink">
                      {item.name}
                    </div>
                    <div className="truncate text-[10px] font-semibold text-ink/60">
                      {item.state}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-black ${
                      alreadyAdded
                        ? 'bg-emerald-india/10 text-emerald-india'
                        : 'bg-saffron text-ink'
                    }`}
                  >
                    {alreadyAdded ? 'Open →' : '+ Add'}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* User's custom added cities */}
      {customCities.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-black uppercase tracking-wider text-ink/55">
            Your Added Cities:
          </span>
          {customCities.map((c) => (
            <span
              key={c.id}
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-amber-100 px-2.5 py-0.5 text-[11px] font-black text-ink"
            >
              <button
                type="button"
                onClick={() => onSelectCity(c.id)}
                className="cursor-pointer hover:underline"
              >
                {c.name}
              </button>
              <button
                type="button"
                onClick={() => onRemoveCustomCity(c.id)}
                aria-label={`Remove ${c.name}`}
                className="cursor-pointer text-red-700 hover:text-red-900"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </section>
  )
}

export default CitySearchBar
