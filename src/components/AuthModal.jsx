import { useState } from 'react'
import {
  checkPasswordStrength,
  loginUser,
  normalizeUserId,
  registerUser,
} from '../services/authService'
import { isFirebaseConfigured } from '../services/firebase'

function AuthModal({ cities, defaultCityId, onClose, onAuthSuccess }) {
  const [mode, setMode] = useState('register') // 'login' | 'register'
  const [fullName, setFullName] = useState('')
  const [userId, setUserId] = useState('')
  const [email, setEmail] = useState('')
  const [cityId, setCityId] = useState(defaultCityId || cities[0]?.id || 'jaipur')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const strength = checkPasswordStrength(password)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (mode === 'register' && password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      let session
      if (mode === 'register') {
        const pickedCity = cities.find((c) => c.id === cityId)
        session = await registerUser({
          fullName,
          userId,
          email,
          cityId,
          cityName: pickedCity?.name || cityId,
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
      className="fixed inset-0 z-[950] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Citizen Login and Registration"
    >
      <div className="w-full max-w-md rounded-3xl border-[3px] border-ink bg-white p-6 shadow-[8px_8px_0_#1F2A24]">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-block rounded-lg border-2 border-ink bg-saffron px-2.5 py-0.5 text-[10px] font-black uppercase text-ink">
              🔒 Secure Citizen Account
            </span>
            <h2 className="mt-1.5 text-2xl font-black text-emerald-india">
              {mode === 'register' ? 'Register Citizen' : 'Citizen Login'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close login modal"
            className="cursor-pointer rounded-xl border-2 border-ink bg-cream px-2.5 py-1 text-sm font-black text-ink hover:bg-red-100"
          >
            ×
          </button>
        </div>

        {/* Mode toggle */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => { setMode('login'); setError('') }}
            className={`cursor-pointer rounded-xl border-2 border-ink py-2 text-xs font-black uppercase ${
              mode === 'login' ? 'bg-emerald-india text-white shadow-[2px_2px_0_#111]' : 'bg-cream text-ink'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError('') }}
            className={`cursor-pointer rounded-xl border-2 border-ink py-2 text-xs font-black uppercase ${
              mode === 'register' ? 'bg-emerald-india text-white shadow-[2px_2px_0_#111]' : 'bg-cream text-ink'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3" autoComplete="on">
          {mode === 'register' && (
            <div>
              <label className="mb-1 block text-[11px] font-black uppercase text-ink/70">
                Full Name
              </label>
              <input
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
            <label className="mb-1 block text-[11px] font-black uppercase text-ink/70">
              User ID (lowercase, numbers, _)
            </label>
            <input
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
                <label className="mb-1 block text-[11px] font-black uppercase text-ink/70">
                  Email Address
                </label>
                <input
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

              <div>
                <label className="mb-1 block text-[11px] font-black uppercase text-ink/70">
                  Home City (Your scores boost this city!)
                </label>
                <select
                  value={cityId}
                  onChange={(e) => setCityId(e.target.value)}
                  className="w-full rounded-xl border-2 border-ink bg-cream px-3 py-2 text-xs font-bold text-ink focus:outline-none focus:ring-2 focus:ring-saffron"
                >
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.state})
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-[11px] font-black uppercase text-ink/70">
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
              <label className="mb-1 block text-[11px] font-black uppercase text-ink/70">
                Confirm Password
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full rounded-xl border-2 border-ink bg-cream px-3 py-2 text-xs font-bold text-ink focus:outline-none focus:ring-2 focus:ring-saffron"
              />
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
              ? 'Verifying...'
              : mode === 'register'
                ? 'Create Secure Account →'
                : 'Sign In Securely →'}
          </button>
        </form>

        <p className="mt-3 text-center text-[10px] font-semibold text-ink/60">
          {isFirebaseConfigured
            ? 'Secured by Firebase Auth (salted scrypt). Passwords are never saved in Firestore.'
            : 'Local security: Web Crypto PBKDF2-SHA256 (120k rounds) + random salt + 5-try lockout. Zero plaintext storage.'}
        </p>
      </div>
    </div>
  )
}

export default AuthModal
