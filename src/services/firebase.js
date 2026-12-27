import { initializeApp } from 'firebase/app'
import { getAuth, onAuthStateChanged, signInAnonymously } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

// Read free Firebase Spark Plan keys from Vite environment variables (.env.local).
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

// Automatically detect whether real Firebase keys have been configured.
// If not, the app safely falls back to localStorage preview mode.
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    !firebaseConfig.apiKey.includes('your_api_key'),
)

let app = null
let auth = null
let db = null

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig)
  auth = getAuth(app)
  db = getFirestore(app)
}

// Sign the player in anonymously (no email/password needed on Spark Plan).
export async function ensureAnonymousPlayer() {
  if (!isFirebaseConfigured || !auth) {
    return {
      uid: 'local-guest',
      label: 'Guest (Local)',
      mode: 'local',
    }
  }

  if (auth.currentUser) {
    return {
      uid: auth.currentUser.uid,
      label: `Citizen #${auth.currentUser.uid.slice(0, 6)}`,
      mode: 'firebase',
    }
  }

  const credential = await signInAnonymously(auth)
  return {
    uid: credential.user.uid,
    label: `Citizen #${credential.user.uid.slice(0, 6)}`,
    mode: 'firebase',
  }
}

// Subscribe cleanly to Firebase Auth state changes so expired/mismatched sessions are caught.
export function watchAuthState(callback) {
  if (!isFirebaseConfigured || !auth) return () => {}
  return onAuthStateChanged(auth, callback)
}

export { app, auth, db }
