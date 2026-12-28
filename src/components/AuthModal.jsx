import { useEffect, useRef, useState } from 'react'
import {
  checkPasswordStrength,
  loginUser,
  normalizeUserId,
  registerUser,
} from '../services/authService'
import { searchIndianCities, slugifyCity } from '../services/citySearchService'
import { isFirebaseConfigured } from '../services/firebase'

function AuthModal({ cities, defaultCityId, pendingEvents = [], onClose, onAuthSuccess }) {
  const defaultCity = cities.find((c) => c.id === defaultCityId) || cities[0] || null

  const [mode, setMode] = useState('register') // 'login' | 'register'
  const [fullName, setFullName] = useState('')
  const [userId, setUserId] = useState('')
  const [email, setEmail] = useState('')

  // Selected permanent Home City (existing OR freshly searched from OSM/directory!)
  const [selectedCity, setSelectedCity] = useState(() =>
    defaultCity
      ? {
          id: defaultCity.id,
          name: defaultCity.name,
          state: defaultCity.state,
          lat: defaultCity.coordinates?.[0] ?? null,
          lng: defaultCity.coordinates?.[1] ?? null,
          nickname: defaultCity.nickname,
          landmarkName: defaultCity.landmark?.name,
        }
      : null,
  )
  const [cityQuery, setCityQuery] = useState('')
  const [cityResults, setCityResults] = useState([])
  const [citySearching, setCitySearching] = useState(false)
  const [citySearchNote, setCitySearchNote] = useState('')
  const searchReqRef = useRef(0)
  const dialogRef = useRef(null)

  useEffect(() => {
    dialogRef.current?.focus()
  }, [])

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const strength = checkPasswordStrength(password)
  const hasUnpickedResults = cityResults.length > 0
  const hasUnsearchedQuery = Boolean(
    cityQuery.trim() &&
      cityQuery.trim().toLowerCase() !== (selectedCity?.name || '').toLowerCase(),
  )
  const guestDiscardCount =
    mode === 'register' && selectedCity
      ? pendingEvents.filter((ev) => ev.cityId !== selectedCity.id).length
      : mode === 'login'
        ? pendingEvents.length
        : 0

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape' && !submitting) {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, submitting])

  async function handleCitySearch() {
    const trimmed = cityQuery.trim()
    if (trimmed.length < 2) {
      setCitySearchNote('Type at least 2 letters of an Indian city or town.')
      return
    }
    const reqId = ++searchReqRef.current
    setCitySearching(true)
    setCitySearchNote('')
    setCityResults([])

    try {
      // Check already-loaded cities first, then offline catalog + OSM Nominatim!
      const lower = trimmed.toLowerCase()
      const existingMatches = cities
        .filter((c) => c.name.toLowerCase().includes(lower))
        .map((c) => ({
          name: c.name,
          state: c.state,
          lat: c.coordinates?.[0] ?? 22.5,
          lng: c.coordinates?.[1] ?? 79.0,
          nickname: c.nickname,
          landmark: c.landmark?.name,
        }))

      const remote = await searchIndianCities(trimmed)
      if (reqId !== searchReqRef.current) return
      const seen = new Set()
      const combined = [...existingMatches, ...remote.results].filter((item) => {
        const key = slugifyCity(item.name)
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })

      setCityResults(combined)
      if (!combined.length) {
        setCitySearchNote(`No Indian city found for "${trimmed}".`)
      } else {
        setError('')
        setCitySearchNote(
          remote.source === 'osm'
            ? 'Results from OpenStreetMap — click Select on your city below!'
            : 'Click Select on your city below (auto-creates its 3D Hub & leaderboard!).',
        )
      }
    } catch (err) {
      if (reqId !== searchReqRef.current) return
      setCitySearchNote(err.message || 'Could not search right now.')
    } finally {
      if (reqId === searchReqRef.current) {
        setCitySearching(false)
      }
    }
  }

  function handlePickCity(item) {
    searchReqRef.current += 1
    const id = slugifyCity(item.name)
    setSelectedCity({
      id,
      name: item.name,
      state: item.state || 'India',
      lat: item.lat,
      lng: item.lng,
      nickname: item.nickname || 'Swachh City',
      landmarkName: item.landmark || `${item.name} Heritage Square`,
    })
    setCityResults([])
    setCityQuery('')
    setCitySearchNote('')
    setError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (mode === 'register') {
      if (hasUnpickedResults) {
        setError('Please click "Select" on your city from the search results below.')
        return
      }
      if (hasUnsearchedQuery) {
        setError(`Click "Search" to look up and select "${cityQuery.trim()}" first.`)
        if (cityQuery.trim().length >= 2 && !citySearching) {
          handleCitySearch()
        }
        return
      }
      if (!selectedCity) {
        setError('Please search and select your home city.')
        return
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.')
        return
      }
    }

    setSubmitting(true)
    try {
      let session
      if (mode === 'register') {
        session = await registerUser({
          fullName,
          userId,
          email,
          cityId: selectedCity.id,
          cityName: selectedCity.name,
          cityState: selectedCity.state,
          cityLat: selectedCity.lat,
          cityLng: selectedCity.lng,
          cityNickname: selectedCity.nickname,
          landmarkName: selectedCity.landmarkName,
          password,
        })
      } else {
        session = await loginUser({ userId, password })
      }
      onAuthSuccess(session)
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[950] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Citizen Login and Registration"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) {
          onClose()
        }
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="my-auto max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border-[3px] border-ink bg-white p-5 shadow-[8px_8px_0_#1F2A24] focus:outline-none sm:p-6"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-block rounded-lg border-2 border-ink bg-saffron px-2.5 py-0.5 text-[10px] font-black uppercase text-ink">
              🔒 Secure Citizen Account
            </span>
            <h2 className="mt-1.5 text-2xl font-black text-emerald-india">
              {mode === 'register' ? 'Register & Create City' : 'Citizen Login'}
            </h2>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close login modal"
            className="cursor-pointer rounded-xl border-2 border-ink bg-cream px-2.5 py-1 text-sm font-black text-ink hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            ×
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={submitting}
            onClick={() => { setMode('login'); setError('') }}
            className={`cursor-pointer rounded-xl border-2 border-ink py-2 text-xs font-black uppercase disabled:cursor-not-allowed disabled:opacity-60 ${
              mode === 'login' ? 'bg-emerald-india text-white shadow-[2px_2px_0_#111]' : 'bg-cream text-ink'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => { setMode('register'); setError('') }}
            className={`cursor-pointer rounded-xl border-2 border-ink py-2 text-xs font-black uppercase disabled:cursor-not-allowed disabled:opacity-60 ${
              mode === 'register' ? 'bg-emerald-india text-white shadow-[2px_2px_0_#111]' : 'bg-cream text-ink'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3" autoComplete="on">
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-fullname" className="mb-1 block text-[11px] font-black uppercase text-ink/70">
                Full Name
              </label>
              <input
                id="auth-fullname"
                type="text"
                required
                maxLength={40}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Aarav Sharma"
                className="w-full rounded-xl border-2 border-ink bg-cream px-3 py-2 text-xs font-bold text-ink focus:outline-none focus:ring-2 focus:ring-saffron"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-userid" className="mb-1 block text-[11px] font-black uppercase text-ink/70">
              User ID (lowercase, numbers, _)
            </label>
            <input
              id="auth-userid"
              type="text"
              required
              maxLength={20}
              autoComplete="username"
              value={userId}
              onChange={(e) => setUserId(normalizeUserId(e.target.value))}
              placeholder="e.g. aarav_jpr"
              className="w-full rounded-xl border-2 border-ink bg-cream px-3 py-2 font-mono text-xs font-bold text-ink focus:outline-none focus:ring-2 focus:ring-saffron"
            />
          </div>

          {mode === 'register' && (
            <>
              <div>
                <label htmlFor="auth-email" className="mb-1 block text-[11px] font-black uppercase text-ink/70">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  maxLength={80}
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aarav@example.com"
                  className="w-full rounded-xl border-2 border-ink bg-cream px-3 py-2 text-xs font-bold text-ink focus:outline-none focus:ring-2 focus:ring-saffron"
                />
              </div>

              {/* Search & select ANY Indian city directly during registration! */}
              <div className="rounded-2xl border-2 border-ink/20 bg-cream/70 p-3">
                <label htmlFor="auth-city-search" className="mb-1 block text-[11px] font-black uppercase text-ink/80">
                  Your Permanent Home City (Cannot Change Later!)
                </label>

                {selectedCity && (
                  <div className="mb-2 flex items-center justify-between rounded-xl border-2 border-emerald-india bg-emerald-50 px-3 py-1.5 text-xs">
                    <span className="font-black text-emerald-india">
                      📍 {selectedCity.name} ({selectedCity.state})
                    </span>
                    <span className="rounded-md bg-emerald-india px-1.5 py-0.5 text-[9px] font-black text-white uppercase">
                      Locked on Signup
                    </span>
                  </div>
                )}

                <div className="flex gap-1.5">
                  <input
                    id="auth-city-search"
                    type="text"
                    value={cityQuery}
                    onChange={(e) => setCityQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        if (!citySearching) handleCitySearch()
                      }
                    }}
                    placeholder="Search any city (e.g. Surat, Shimla)..."
                    className="flex-1 rounded-xl border-2 border-ink bg-white px-2.5 py-1.5 text-xs font-bold text-ink focus:outline-none focus:ring-2 focus:ring-saffron"
                  />
                  <button
                    type="button"
                    disabled={citySearching}
                    onClick={handleCitySearch}
                    className="shrink-0 cursor-pointer rounded-xl border-2 border-ink bg-saffron px-3 py-1.5 text-[11px] font-black uppercase text-ink shadow-[2px_2px_0_#111] disabled:opacity-60"
                  >
                    {citySearching ? '...' : 'Search'}
                  </button>
                </div>

                {hasUnsearchedQuery && !citySearching && cityResults.length === 0 && (
                  <p className="mt-1.5 text-[10px] font-black text-saffron-deep">
                    Press Search to find &amp; select &ldquo;{cityQuery.trim()}&rdquo; before registering.
                  </p>
                )}

                {citySearchNote && (
                  <p className="mt-1.5 text-[10px] font-bold text-ink/70">{citySearchNote}</p>
                )}

                {cityResults.length > 0 && (
                  <div className="mt-2 max-h-36 space-y-1 overflow-y-auto">
                    {cityResults.map((item) => (
                      <button
                        key={`${item.name}-${item.lat}-${item.lng}`}
                        type="button"
                        onClick={() => handlePickCity(item)}
                        className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-ink/25 bg-white px-2.5 py-1.5 text-left text-xs font-bold hover:bg-amber-100"
                      >
                        <span>
                          {item.name}{' '}
                          <span className="text-[10px] font-semibold text-ink/60">
                            ({item.state})
                          </span>
                        </span>
                        <span className="text-[10px] font-black text-emerald-india">Select</span>
                      </button>
                    ))}
                  </div>
                )}

                <p className="mt-1.5 text-[10px] font-semibold text-ink/60">
                  ⚠️ Permanent 1-city lock: You can visit other cities, but can only score &amp; rank for your chosen Home City!
                </p>
              </div>
            </>
          )}

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="auth-password" className="text-[11px] font-black uppercase text-ink/70">
                Password
              </label>
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="cursor-pointer text-[10px] font-bold text-emerald-india hover:underline"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            <input
              id="auth-password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 8 chars, A-Z, a-z, 0-9"
              className="w-full rounded-xl border-2 border-ink bg-cream px-3 py-2 text-xs font-bold text-ink focus:outline-none focus:ring-2 focus:ring-saffron"
            />
            {mode === 'register' && password.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1 text-[10px] font-bold">
                <span className={strength.checks.length ? 'text-emerald-india' : 'text-ink/45'}>
                  {strength.checks.length ? '✓' : '○'} 8+ chars
                </span>
                <span className={strength.checks.upper ? 'text-emerald-india' : 'text-ink/45'}>
                  {strength.checks.upper ? '✓' : '○'} A-Z
                </span>
                <span className={strength.checks.lower ? 'text-emerald-india' : 'text-ink/45'}>
                  {strength.checks.lower ? '✓' : '○'} a-z
                </span>
                <span className={strength.checks.digit ? 'text-emerald-india' : 'text-ink/45'}>
                  {strength.checks.digit ? '✓' : '○'} 0-9
                </span>
              </div>
            )}
          </div>

          {mode === 'register' && (
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label htmlFor="auth-confirm-password" className="text-[11px] font-black uppercase text-ink/70">
                  Confirm Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((s) => !s)}
                  className="cursor-pointer text-[10px] font-bold text-emerald-india hover:underline"
                >
                  {showConfirmPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                id="auth-confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full rounded-xl border-2 border-ink bg-cream px-3 py-2 text-xs font-bold text-ink focus:outline-none focus:ring-2 focus:ring-saffron"
              />
            </div>
          )}

          {guestDiscardCount > 0 && (
            <div className="rounded-xl border-2 border-amber-400 bg-amber-50 px-3 py-2 text-[11px] font-bold text-ink/85">
              {mode === 'login'
                ? `⚠️ Notice: You have ${guestDiscardCount} queued guest game${guestDiscardCount === 1 ? '' : 's'}. Only games matching your account’s permanent Home City can sync.`
                : `⚠️ Notice: ${guestDiscardCount} queued guest game${guestDiscardCount === 1 ? '' : 's'} from other cit${guestDiscardCount === 1 ? 'y' : 'ies'} will be cleared when signing into ${selectedCity?.name || 'your Home City'}.`}
            </div>
          )}

          {error && (
            <div className="rounded-xl border-2 border-red-400 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full cursor-pointer rounded-xl border-[3px] border-ink bg-emerald-india py-2.5 text-sm font-black uppercase text-white shadow-[4px_4px_0_#111] transition-transform hover:-translate-y-0.5 disabled:opacity-60"
          >
            {submitting
              ? mode === 'register'
                ? 'Creating...'
                : 'Signing in...'
              : mode === 'register'
                ? 'Register & Enter My City →'
                : 'Sign In Securely →'}
          </button>
        </form>

        <p className="mt-3 text-center text-[10px] font-semibold text-ink/60">
          {isFirebaseConfigured
            ? 'Secured by Firebase Auth (salted scrypt). Home city is locked once registered.'
            : 'Local security: Web Crypto PBKDF2-SHA256 (120k rounds) + random salt + 5-try lockout.'}
        </p>
      </div>
    </div>
  )
}

export default AuthModal
