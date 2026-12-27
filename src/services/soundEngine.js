// Zero-dependency Web Audio API sound engine for Swachh Bharat Quest.
// Synthesizes original desi arcade sounds (no copyrighted MP3s required!).

const MUTE_KEY = 'swachh-bharat-quest-sound-enabled'

let audioCtx = null

function getContext() {
  if (typeof window === 'undefined') return null
  const AudioContextClass = window.AudioContext || window.webkitAudioContext
  if (!AudioContextClass) return null
  if (!audioCtx) {
    audioCtx = new AudioContextClass()
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

export function isSoundEnabled() {
  if (typeof localStorage === 'undefined') return true
  const stored = localStorage.getItem(MUTE_KEY)
  return stored === null ? true : stored === 'true'
}

export function setSoundEnabled(enabled) {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(MUTE_KEY, String(Boolean(enabled)))
  } catch {
    // Ignore storage restriction errors.
  }
}

// Helper to play one clean synthesized tone envelope.
function playTone({ freq, endFreq = null, duration = 0.14, type = 'triangle', gain = 0.14, delay = 0 }) {
  if (!isSoundEnabled()) return
  const ctx = getContext()
  if (!ctx) return

  const startTime = ctx.currentTime + delay
  const osc = ctx.createOscillator()
  const vol = ctx.createGain()

  osc.type = type
  osc.frequency.setValueAtTime(freq, startTime)
  if (endFreq !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + duration)
  }

  vol.gain.setValueAtTime(0.001, startTime)
  vol.gain.linearRampToValueAtTime(gain, startTime + 0.015)
  vol.gain.exponentialRampToValueAtTime(0.001, startTime + duration)

  osc.connect(vol)
  vol.connect(ctx.destination)

  osc.start(startTime)
  osc.stop(startTime + duration + 0.02)
}

// Subtle snappy UI button pop.
export function playClick() {
  playTone({ freq: 520, endFreq: 680, duration: 0.06, type: 'sine', gain: 0.08 })
}

// Crisp arcade ding — rises in pitch with higher combo streaks!
export function playSuccess(combo = 1) {
  const pitchBoost = Math.min(combo - 1, 6) * 55
  playTone({ freq: 523 + pitchBoost, duration: 0.12, type: 'triangle', gain: 0.14 })
  playTone({ freq: 659 + pitchBoost, duration: 0.16, type: 'triangle', gain: 0.14, delay: 0.08 })
}

// Funny descending wah-bzzt for wrong sorts or low-budget misses.
export function playFail() {
  playTone({ freq: 240, endFreq: 130, duration: 0.22, type: 'sawtooth', gain: 0.1 })
}

// Punchy rubber-stamp thud for E-Challan / ward decisions.
export function playChallanStamp() {
  playTone({ freq: 165, endFreq: 62, duration: 0.14, type: 'square', gain: 0.12 })
  playTone({ freq: 440, endFreq: 310, duration: 0.09, type: 'triangle', gain: 0.08, delay: 0.02 })
}

// Iconic cheeky Indian highway double-honk ("Horn OK Please!").
export function playHorn() {
  playTone({ freq: 392, duration: 0.12, type: 'sawtooth', gain: 0.09, delay: 0 })
  playTone({ freq: 494, duration: 0.12, type: 'sawtooth', gain: 0.07, delay: 0 })
  playTone({ freq: 392, duration: 0.18, type: 'sawtooth', gain: 0.09, delay: 0.17 })
  playTone({ freq: 494, duration: 0.18, type: 'sawtooth', gain: 0.07, delay: 0.17 })
}

// Cheerful 7 AM "Gaadiwala" morning arrival chime.
export function playGaadiChime() {
  const notes = [523, 659, 784, 659, 880]
  notes.forEach((freq, i) => {
    playTone({ freq, duration: 0.13, type: 'triangle', gain: 0.12, delay: i * 0.11 })
  })
}

// Water-splash whoosh feel for Pre-Monsoon Nala Blitz drain clears.
export function playSplash() {
  playTone({ freq: 620, endFreq: 260, duration: 0.14, type: 'sine', gain: 0.11 })
  playTone({ freq: 880, endFreq: 1120, duration: 0.12, type: 'triangle', gain: 0.08, delay: 0.08 })
}

// Celebratory desi dhol-inspired beat + bright chord on Level-Up / Landmark Restore.
export function playDholCelebration() {
  // Low dhol beats (dhum-tak-dhum)
  playTone({ freq: 118, endFreq: 68, duration: 0.16, type: 'sine', gain: 0.24, delay: 0 })
  playTone({ freq: 185, endFreq: 110, duration: 0.11, type: 'triangle', gain: 0.16, delay: 0.14 })
  playTone({ freq: 118, endFreq: 64, duration: 0.2, type: 'sine', gain: 0.24, delay: 0.26 })
  playTone({ freq: 245, endFreq: 150, duration: 0.1, type: 'triangle', gain: 0.15, delay: 0.36 })

  // Bright victory fanfare arpeggio
  const fanfare = [523, 659, 784, 1046]
  fanfare.forEach((freq, idx) => {
    playTone({
      freq,
      duration: 0.28,
      type: 'triangle',
      gain: 0.12,
      delay: 0.34 + idx * 0.075,
    })
  })
}
