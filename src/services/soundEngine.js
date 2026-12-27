// Zero-dependency Web Audio API foley & sound engine for Swachh Bharat Quest.
// Synthesizes original desi arcade sounds (no copyrighted MP3s required!).

const MUTE_KEY = 'swachh-bharat-quest-sound-enabled'

let audioCtx = null
let cachedNoiseBuffer = null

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

function getNoiseBuffer(ctx) {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer
  }
  const length = Math.floor(ctx.sampleRate * 0.5)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1
  }
  cachedNoiseBuffer = buffer
  return buffer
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

// Helper to play filtered white noise for water splashes, dhol skin slaps, and stamps.
function playNoise({ duration = 0.12, filterFreq = 900, endFreq = 400, filterType = 'bandpass', gain = 0.12, delay = 0 }) {
  if (!isSoundEnabled()) return
  const ctx = getContext()
  if (!ctx) return

  const startTime = ctx.currentTime + delay
  const src = ctx.createBufferSource()
  src.buffer = getNoiseBuffer(ctx)

  const filter = ctx.createBiquadFilter()
  filter.type = filterType
  filter.frequency.setValueAtTime(filterFreq, startTime)
  filter.frequency.exponentialRampToValueAtTime(Math.max(60, endFreq), startTime + duration)
  filter.Q.value = 1.6

  const vol = ctx.createGain()
  vol.gain.setValueAtTime(0.001, startTime)
  vol.gain.linearRampToValueAtTime(gain, startTime + 0.01)
  vol.gain.exponentialRampToValueAtTime(0.001, startTime + duration)

  src.connect(filter)
  filter.connect(vol)
  vol.connect(ctx.destination)

  src.start(startTime)
  src.stop(startTime + duration + 0.02)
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

// Punchy rubber-stamp thud + paper slap for E-Challan stamps.
export function playChallanStamp() {
  playNoise({ duration: 0.08, filterFreq: 1200, endFreq: 420, gain: 0.14 })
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

// Cheeky synthesized "MOOO!" for VIP Road Cows.
export function playCowMoo() {
  playTone({ freq: 148, endFreq: 112, duration: 0.34, type: 'sawtooth', gain: 0.08 })
  playTone({ freq: 295, endFreq: 215, duration: 0.32, type: 'triangle', gain: 0.05, delay: 0.03 })
}

// Rising Garam Chai Turbo whistle shimmer!
export function playTurboWhistle() {
  playTone({ freq: 440, endFreq: 1180, duration: 0.24, type: 'sine', gain: 0.11 })
  playNoise({ duration: 0.18, filterFreq: 1800, endFreq: 3200, filterType: 'bandpass', gain: 0.07, delay: 0.04 })
}

// Cheerful 7 AM "Gaadiwala" morning arrival chime.
export function playGaadiChime() {
  const notes = [523, 659, 784, 659, 880]
  notes.forEach((freq, i) => {
    playTone({ freq, duration: 0.13, type: 'triangle', gain: 0.12, delay: i * 0.11 })
  })
}

// Water-splash whoosh feel for Pre-Monsoon Nala Blitz & Water Cannon.
export function playSplash() {
  playNoise({ duration: 0.15, filterFreq: 1450, endFreq: 360, filterType: 'bandpass', gain: 0.15 })
  playTone({ freq: 620, endFreq: 260, duration: 0.14, type: 'sine', gain: 0.09 })
  playTone({ freq: 880, endFreq: 1120, duration: 0.11, type: 'triangle', gain: 0.07, delay: 0.07 })
}

// Celebratory desi dhol-inspired beat (skin slap + bass thump) + bright chord!
export function playDholCelebration() {
  playNoise({ duration: 0.06, filterFreq: 950, endFreq: 320, gain: 0.12, delay: 0 })
  playTone({ freq: 118, endFreq: 68, duration: 0.16, type: 'sine', gain: 0.24, delay: 0 })
  playNoise({ duration: 0.05, filterFreq: 1300, endFreq: 500, gain: 0.11, delay: 0.14 })
  playTone({ freq: 185, endFreq: 110, duration: 0.11, type: 'triangle', gain: 0.16, delay: 0.14 })
  playNoise({ duration: 0.07, filterFreq: 950, endFreq: 300, gain: 0.13, delay: 0.26 })
  playTone({ freq: 118, endFreq: 64, duration: 0.2, type: 'sine', gain: 0.24, delay: 0.26 })
  playTone({ freq: 245, endFreq: 150, duration: 0.1, type: 'triangle', gain: 0.15, delay: 0.36 })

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
