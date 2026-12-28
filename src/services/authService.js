import {
  createUserWithEmailAndPassword,
  deleteUser,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'
import { doc, getDoc, serverTimestamp, writeBatch } from 'firebase/firestore'
import { auth, db, ensureAnonymousPlayer, isFirebaseConfigured } from './firebase.js'

// Storage keys (never store plaintext passwords anywhere!)
const USERS_DB_KEY = 'swachh-bharat-quest-users-v1'
const SESSION_KEY = 'swachh-bharat-quest-session-v1'
const LOCKOUT_KEY = 'swachh-bharat-quest-auth-lock-v1'

const PBKDF2_ITERATIONS = 120000
const MAX_FAILED_ATTEMPTS = 5
const LOCKOUT_MS = 30 * 1000 // 30-second cooldown after 5 wrong passwords

let authTransitionDepth = 0

export function isAuthTransitionInProgress() {
  return authTransitionDepth > 0
}

// Strip ASCII control characters and trim whitespace to avoid noisy/unsafe inputs.
export function sanitizeText(value = '', maxLen = 40) {
  return String(value)
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen)
}

export function normalizeUserId(raw = '') {
  return sanitizeText(raw, 24).toLowerCase().replace(/^@/, '')
}

export function isValidUserId(userId) {
  return /^[a-z0-9_]{3,20}$/.test(userId)
}

export function isValidEmail(email = '') {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email).trim())
}

// Strong password checker: 8+ chars, uppercase, lowercase, and number.
export function checkPasswordStrength(password = '') {
  const checks = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    digit: /[0-9]/.test(password),
  }
  const score = Object.values(checks).filter(Boolean).length
  return {
    checks,
    score,
    ok: checks.length && checks.upper && checks.lower && checks.digit,
  }
}

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2)
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  }
  return out
}

// Constant-time string comparison to reduce timing leaks.
function timingSafeEqualHex(a = '', b = '') {
  if (a.length !== b.length || a.length === 0) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

// Hash password using Web Crypto API PBKDF2-SHA256 with random per-user salt.
async function hashPassword(password, saltHex = null) {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Secure Web Crypto API is unavailable in this browser.')
  }
  const enc = new TextEncoder()
  const salt = saltHex
    ? hexToBytes(saltHex)
    : globalThis.crypto.getRandomValues(new Uint8Array(16))

  const keyMaterial = await globalThis.crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits'],
  )
  const bits = await globalThis.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  )

  return {
    saltHex: bytesToHex(salt),
    hashHex: bytesToHex(new Uint8Array(bits)),
  }
}

// Brute-force lockout helpers
function readLockState() {
  try {
    return JSON.parse(localStorage.getItem(LOCKOUT_KEY) || '{"fails":0,"until":0}')
  } catch {
    return { fails: 0, until: 0 }
  }
}

function writeLockState(state) {
  try {
    localStorage.setItem(LOCKOUT_KEY, JSON.stringify(state))
  } catch {
    // Ignore quota errors
  }
}

export function getLockoutRemainingSeconds() {
  const { until } = readLockState()
  return until > Date.now() ? Math.ceil((until - Date.now()) / 1000) : 0
}

function recordFailedLogin() {
  const cur = readLockState()
  const nextFails = cur.fails + 1
  if (nextFails >= MAX_FAILED_ATTEMPTS) {
    writeLockState({ fails: 0, until: Date.now() + LOCKOUT_MS })
    return LOCKOUT_MS / 1000
  }
  writeLockState({ fails: nextFails, until: 0 })
  return 0
}

function clearFailedLogins() {
  writeLockState({ fails: 0, until: 0 })
}

function readLocalUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_DB_KEY) || '{}')
  } catch {
    return {}
  }
}

function writeLocalUsers(users) {
  try {
    localStorage.setItem(USERS_DB_KEY, JSON.stringify(users))
  } catch {
    // Ignore storage limits
  }
}

function saveSession(profile) {
  const safeProfile = {
    uid: profile.uid,
    userId: profile.userId,
    fullName: profile.fullName,
    cityId: profile.cityId,
    cityName: profile.cityName,
    cityState: profile.cityState || 'India',
    cityLat: profile.cityLat ?? null,
    cityLng: profile.cityLng ?? null,
    cityNickname: profile.cityNickname || 'Swachh City',
    landmarkName: profile.landmarkName || `${profile.cityName} Heritage Square`,
    mode: profile.mode,
    label: `@${profile.userId}`,
  }
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(safeProfile))
  } catch {
    // Ignore storage limits
  }
  return safeProfile
}

export function getStoredSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    // Discard stale local-preview sessions when real Firebase Cloud is active!
    if (
      isFirebaseConfigured &&
      (parsed?.mode !== 'firebase' || String(parsed?.uid || '').startsWith('local'))
    ) {
      localStorage.removeItem(SESSION_KEY)
      return null
    }
    return parsed
  } catch {
    return null
  }
}

function isNetworkAuthError(err) {
  const code = err?.code || ''
  return (
    code === 'auth/network-request-failed' ||
    code === 'auth/timeout' ||
    code === 'unavailable'
  )
}

function mapFirebaseAuthError(err, mode = 'login') {
  const code = err?.code || ''
  if (code === 'auth/email-already-in-use') {
    return 'That User ID is already registered. Try logging in or pick another.'
  }
  if (code === 'auth/weak-password') {
    return 'Password needs 8+ characters with uppercase, lowercase, and a number.'
  }
  if (code === 'auth/network-request-failed' || code === 'auth/timeout' || code === 'unavailable') {
    return 'Network error — please check your internet connection and try again.'
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many attempts right now. Please wait a minute and try again.'
  }
  if (mode === 'register') {
    return 'Could not create your account right now. Please try again.'
  }
  return 'Invalid User ID or password.'
}

// Synthetic email for mapping @user_id cleanly into Firebase Email/Password Auth.
function userIdToFirebaseEmail(userId) {
  return `${userId}@citizens.swachhbharatquest.app`
}

export async function recoverSessionFromFirebaseUser(fbUser) {
  if (!isFirebaseConfigured || !auth || !db || !fbUser || fbUser.isAnonymous) {
    return { status: 'missing-profile', session: null }
  }
  try {
    const profileSnap = await getDoc(doc(db, 'users', fbUser.uid))
    if (!profileSnap.exists()) {
      await signOut(auth).catch(() => {})
      return { status: 'missing-profile', session: null }
    }
    const data = profileSnap.data()
    if (!data?.userId || !data?.cityId || !data?.cityName) {
      await signOut(auth).catch(() => {})
      return { status: 'missing-profile', session: null }
    }
    return {
      status: 'ok',
      session: saveSession({
        uid: fbUser.uid,
        userId: data.userId,
        fullName: data.fullName || data.userId,
        cityId: data.cityId,
        cityName: data.cityName,
        cityState: data.cityState || 'India',
        cityLat: data.cityLat ?? null,
        cityLng: data.cityLng ?? null,
        cityNickname: data.cityNickname,
        landmarkName: data.landmarkName,
        mode: 'firebase',
      }),
    }
  } catch (err) {
    if (err?.code === 'permission-denied') {
      await signOut(auth).catch(() => {})
      return { status: 'missing-profile', session: null }
    }
    // Transient network / offline error: keep local state intact until Firestore is reachable!
    return { status: 'network-error', session: null }
  }
}

export async function registerUser({
  fullName,
  userId,
  email,
  cityId,
  cityName,
  cityState,
  cityLat,
  cityLng,
  cityNickname,
  landmarkName,
  password,
}) {
  const cleanName = sanitizeText(fullName, 40)
  const cleanUserId = normalizeUserId(userId)
  const cleanEmail = sanitizeText(email, 80).toLowerCase()
  const cleanCityName = sanitizeText(cityName, 40)
  const cleanCityState = sanitizeText(cityState || 'India', 40)

  if (cleanName.length < 2) throw new Error('Full name must be at least 2 characters.')
  if (!isValidUserId(cleanUserId)) {
    throw new Error('User ID must be 3–20 characters using lowercase letters, numbers, or underscore.')
  }
  if (!isValidEmail(cleanEmail)) throw new Error('Please enter a valid email address.')
  if (
    !cityId ||
    cityId.length < 2 ||
    cityId.length > 40 ||
    cleanCityName.length < 2 ||
    cleanCityName.length > 40
  ) {
    throw new Error('Please search and select a valid Indian home city (at least 2 characters).')
  }

  const strength = checkPasswordStrength(password)
  if (!strength.ok) {
    throw new Error('Password needs 8+ characters with uppercase, lowercase, and a number.')
  }

  // Firebase Auth path (salted scrypt managed by Firebase!)
  if (isFirebaseConfigured && auth && db) {
    authTransitionDepth += 1
    try {
      const authEmail = userIdToFirebaseEmail(cleanUserId)
      const usernameRef = doc(db, 'usernames', cleanUserId)
      const existing = await getDoc(usernameRef)
      if (existing.exists()) {
        throw new Error('That User ID is already taken. Try another one.')
      }

      let cred
      try {
        cred = await createUserWithEmailAndPassword(auth, authEmail, password)
      } catch (err) {
        throw new Error(mapFirebaseAuthError(err, 'register'))
      }
      const uid = cred.user.uid

      // Atomically claim the unique username AND create the user profile in one batch.
      // If anything fails (e.g. username race condition), roll back the Auth user cleanly!
      try {
        const batch = writeBatch(db)
        batch.set(usernameRef, {
          uid,
          createdAt: serverTimestamp(),
        })
        batch.set(doc(db, 'users', uid), {
          uid,
          userId: cleanUserId,
          fullName: cleanName,
          contactEmail: cleanEmail,
          cityId,
          cityName: cleanCityName,
          cityState: cleanCityState,
          cityLat: cityLat ?? null,
          cityLng: cityLng ?? null,
          cityNickname: sanitizeText(cityNickname || 'Swachh City', 40),
          landmarkName: sanitizeText(landmarkName || `${cleanCityName} Heritage Square`, 60),
          createdAt: serverTimestamp(),
        })
        await batch.commit()
      } catch (err) {
        await deleteUser(cred.user).catch(() => {})
        await ensureAnonymousPlayer().catch(() => {})
        if (err?.code === 'permission-denied') {
          throw new Error('Selected city or User ID did not pass security validation. Please pick another.')
        }
        throw new Error('Could not reserve that User ID (it may have just been taken). Please try another.')
      }

      clearFailedLogins()
      return saveSession({
        uid,
        userId: cleanUserId,
        fullName: cleanName,
        cityId,
        cityName: cleanCityName,
        cityState: cleanCityState,
        cityLat,
        cityLng,
        cityNickname,
        landmarkName,
        mode: 'firebase',
      })
    } finally {
      authTransitionDepth = Math.max(0, authTransitionDepth - 1)
    }
  }

  // Local Mode path: Web Crypto PBKDF2-SHA256 + 16-byte random salt!
  const users = readLocalUsers()
  if (users[cleanUserId]) {
    throw new Error('That User ID is already registered. Try logging in or pick another.')
  }

  const { saltHex, hashHex } = await hashPassword(password)
  const uid = `local_${cleanUserId}_${Date.now().toString(36)}`

  users[cleanUserId] = {
    uid,
    userId: cleanUserId,
    fullName: cleanName,
    contactEmail: cleanEmail,
    cityId,
    cityName: cleanCityName,
    cityState: cleanCityState,
    cityLat: cityLat ?? null,
    cityLng: cityLng ?? null,
    cityNickname: sanitizeText(cityNickname || 'Swachh City', 40),
    landmarkName: sanitizeText(landmarkName || `${cleanCityName} Heritage Square`, 60),
    passwordSalt: saltHex,
    passwordHash: hashHex,
    createdAt: new Date().toISOString(),
  }
  writeLocalUsers(users)
  clearFailedLogins()

  return saveSession({
    uid,
    userId: cleanUserId,
    fullName: cleanName,
    cityId,
    cityName: cleanCityName,
    cityState: cleanCityState,
    cityLat,
    cityLng,
    cityNickname,
    landmarkName,
    mode: 'local',
  })
}

export async function loginUser({ userId, password }) {
  const lockedSec = getLockoutRemainingSeconds()
  if (lockedSec > 0) {
    throw new Error(`Too many failed attempts. Please wait ${lockedSec}s before trying again.`)
  }

  const cleanUserId = normalizeUserId(userId)
  if (!isValidUserId(cleanUserId) || !password) {
    throw new Error('Invalid User ID or password.')
  }

  if (isFirebaseConfigured && auth && db) {
    authTransitionDepth += 1
    try {
      const cred = await signInWithEmailAndPassword(
        auth,
        userIdToFirebaseEmail(cleanUserId),
        password,
      )
      const profileSnap = await getDoc(doc(db, 'users', cred.user.uid))
      if (!profileSnap.exists()) {
        await signOut(auth).catch(() => {})
        throw new Error('Account profile missing. Please register a fresh User ID.')
      }
      const data = profileSnap.data()
      if (!data.cityId || !data.cityName) {
        await signOut(auth).catch(() => {})
        throw new Error('Account home city missing. Please register again.')
      }
      clearFailedLogins()
      return saveSession({
        uid: cred.user.uid,
        userId: data.userId || cleanUserId,
        fullName: data.fullName || cleanUserId,
        cityId: data.cityId,
        cityName: data.cityName,
        cityState: data.cityState || 'India',
        cityLat: data.cityLat ?? null,
        cityLng: data.cityLng ?? null,
        cityNickname: data.cityNickname,
        landmarkName: data.landmarkName,
        mode: 'firebase',
      })
    } catch (err) {
      if (err?.message?.includes('Account')) {
        throw err
      }
      if (isNetworkAuthError(err) || err?.code === 'auth/too-many-requests') {
        throw new Error(mapFirebaseAuthError(err, 'login'))
      }
      const lock = recordFailedLogin()
      if (lock > 0) {
        throw new Error(`Too many failed attempts. Account login locked for ${lock}s.`)
      }
      throw new Error(mapFirebaseAuthError(err, 'login'))
    } finally {
      authTransitionDepth = Math.max(0, authTransitionDepth - 1)
    }
  }

  // Local Mode PBKDF2 constant-time verification
  const users = readLocalUsers()
  const record = users[cleanUserId]
  if (!record || !record.passwordSalt || !record.passwordHash) {
    // Still run a dummy PBKDF2 check to keep timing uniform & avoid user enumeration
    await hashPassword(password)
    const lock = recordFailedLogin()
    if (lock > 0) {
      throw new Error(`Too many failed attempts. Account login locked for ${lock}s.`)
    }
    throw new Error('Invalid User ID or password.')
  }

  const { hashHex } = await hashPassword(password, record.passwordSalt)
  if (!timingSafeEqualHex(hashHex, record.passwordHash)) {
    const lock = recordFailedLogin()
    if (lock > 0) {
      throw new Error(`Too many failed attempts. Account login locked for ${lock}s.`)
    }
    throw new Error('Invalid User ID or password.')
  }

  clearFailedLogins()
  return saveSession({
    uid: record.uid,
    userId: record.userId,
    fullName: record.fullName,
    cityId: record.cityId,
    cityName: record.cityName,
    cityState: record.cityState || 'India',
    cityLat: record.cityLat ?? null,
    cityLng: record.cityLng ?? null,
    cityNickname: record.cityNickname,
    landmarkName: record.landmarkName,
    mode: 'local',
  })
}

export function clearStoredSession() {
  try {
    localStorage.removeItem(SESSION_KEY)
  } catch {
    // Ignore storage errors
  }
}

export async function logoutUser() {
  clearStoredSession()
  if (isFirebaseConfigured && auth) {
    await signOut(auth).catch(() => {})
  }
}
