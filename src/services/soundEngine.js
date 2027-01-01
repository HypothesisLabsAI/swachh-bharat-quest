// Zero-dependency Web Audio API foley & soundboard engine for Swachh Bharat Quest.
// Synthesizes original desi arcade sounds + supports 100% client-side IndexedDB custom clips!

const MUTE_KEY = 'swachh-bharat-quest-sound-enabled'
const VOLUME_KEY = 'swachh-bharat-quest-sound-volume'
const AUDIO_DB_NAME = 'swachh-bharat-quest-audio-db'
const AUDIO_STORE_NAME = 'customClips'
const MAX_CUSTOM_CLIP_BYTES = Math.round(1.5 * 1024 * 1024)
const CUSTOM_SLOT_IDS = ['victory', 'challan', 'miss']

let audioCtx = null
let masterGainNode = null
let cachedNoiseBuffer = null
let masterVolume = readStoredVolume()
let customClipsInitialized = false
let customClipLoadPromise = null

const customClipsCache = {
  victory: null,
  challan: null,
  miss: null,
}
const modifiedSlots = new Set()
const activeSlotSources = {
  victory: null,
  challan: null,
  miss: null,
}

function readStoredVolume() {
  if (typeof localStorage === 'undefined') return 0.8
  try {
    const raw = parseFloat(localStorage.getItem(VOLUME_KEY) || '')
    if (!Number.isFinite(raw)) return 0.8
    return Math.max(0, Math.min(1, raw))
  } catch {
    return 0.8
  }
}

function getContext() {
  if (typeof window === 'undefined') return null
  const AudioContextClass = window.AudioContext || window.webkitAudioContext
  if (!AudioContextClass) return null
  if (audioCtx && audioCtx.state === 'closed') {
    audioCtx = null
    masterGainNode = null
    cachedNoiseBuffer = null
  }
  if (!audioCtx) {
    audioCtx = new AudioContextClass()
    masterGainNode = audioCtx.createGain()
    masterGainNode.gain.value = masterVolume
    masterGainNode.connect(audioCtx.destination)
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

function getOutputNode(ctx) {
  if (!masterGainNode) {
    masterGainNode = ctx.createGain()
    masterGainNode.gain.value = masterVolume
    masterGainNode.connect(ctx.destination)
  }
  return masterGainNode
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
  try {
    const stored = localStorage.getItem(MUTE_KEY)
    return stored === null ? true : stored === 'true'
  } catch {
    return true
  }
}

function stopActiveSlotSource(slotId) {
  const active = activeSlotSources[slotId]
  if (!active) return
  activeSlotSources[slotId] = null
  try {
    active.stop()
  } catch {
    // Ignore already stopped sources.
  }
  try {
    active.disconnect()
  } catch {
    // Ignore disconnect errors.
  }
}

function stopAllActiveSlots() {
  for (const id of CUSTOM_SLOT_IDS) {
    stopActiveSlotSource(id)
  }
}

export function setSoundEnabled(enabled) {
  if (!enabled) {
    stopAllActiveSlots()
  }
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(MUTE_KEY, String(Boolean(enabled)))
  } catch {
    // Ignore storage restriction errors.
  }
}

export function getMasterVolume() {
  return masterVolume
}

export function setMasterVolume(vol) {
  const safe = Math.max(0, Math.min(1, Number(vol) || 0))
  masterVolume = safe
  if (masterGainNode && audioCtx) {
    masterGainNode.gain.setValueAtTime(safe, audioCtx.currentTime)
  }
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(VOLUME_KEY, String(safe))
    } catch {
      // Ignore storage errors.
    }
  }
  return safe
}

function openAudioDb() {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null)
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(AUDIO_DB_NAME, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(AUDIO_STORE_NAME)) {
        db.createObjectStore(AUDIO_STORE_NAME, { keyPath: 'slotId' })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error || new Error('IndexedDB unavailable'))
  })
}

export async function initCustomSoundSlots() {
  if (customClipsInitialized) return getCustomClipSlots()
  if (customClipLoadPromise) return customClipLoadPromise

  customClipLoadPromise = (async () => {
    let db = null
    try {
      db = await openAudioDb()
      if (!db) {
        customClipsInitialized = true
        return getCustomClipSlots()
      }
      const rows = await new Promise((resolve, reject) => {
        const tx = db.transaction(AUDIO_STORE_NAME, 'readonly')
        const store = tx.objectStore(AUDIO_STORE_NAME)
        const req = store.getAll()
        let resultRows = []
        req.onsuccess = () => {
          resultRows = req.result || []
        }
        req.onerror = () => reject(req.error)
        tx.oncomplete = () => resolve(resultRows)
        tx.onabort = () => reject(tx.error || new Error('Audio read aborted'))
      })
      for (const row of rows) {
        if (CUSTOM_SLOT_IDS.includes(row?.slotId) && row?.data && !modifiedSlots.has(row.slotId)) {
          customClipsCache[row.slotId] = {
            name: row.name || 'Custom Clip',
            rawData: row.data,
            buffer: null,
          }
        }
      }
      customClipsInitialized = true
    } catch {
      customClipsInitialized = true
    } finally {
      try {
        db?.close?.()
      } catch {
        // Ignore close errors.
      }
      customClipLoadPromise = null
    }
    return getCustomClipSlots()
  })()

  return customClipLoadPromise
}

export function getCustomClipSlots() {
  return {
    victory: customClipsCache.victory ? { name: customClipsCache.victory.name } : null,
    challan: customClipsCache.challan ? { name: customClipsCache.challan.name } : null,
    miss: customClipsCache.miss ? { name: customClipsCache.miss.name } : null,
  }
}

export async function saveCustomClip(slotId, file) {
  if (!CUSTOM_SLOT_IDS.includes(slotId)) {
    throw new Error('Invalid soundboard slot.')
  }
  if (!file) throw new Error('Please choose an audio file.')
  if (file.size > MAX_CUSTOM_CLIP_BYTES) {
    throw new Error('Audio file must be 1.5 MB or smaller.')
  }
  const lowerName = (file.name || '').toLowerCase()
  const isAudioExt = /\.(mp3|wav|ogg|m4a|webm|aac)$/.test(lowerName)
  if (!file.type?.startsWith('audio/') && !isAudioExt) {
    throw new Error('Please select a valid audio file (.mp3, .wav, .ogg, .m4a).')
  }

  if (customClipLoadPromise) {
    await customClipLoadPromise.catch(() => {})
  }

  const ctx = getContext()
  if (!ctx) throw new Error('Web Audio API is unavailable in this browser.')

  const arrayBuffer = await file.arrayBuffer()
  let decoded
  try {
    decoded = await ctx.decodeAudioData(arrayBuffer.slice(0))
  } catch {
    throw new Error('Could not decode this audio file. Try a standard MP3 or WAV clip.')
  }

  const cleanName =
    String(file.name || 'custom-clip')
      .replace(/[\u0000-\u001F\u007F]/g, '')
      .trim()
      .slice(0, 40) || 'custom-clip'

  modifiedSlots.add(slotId)

  let db = null
  try {
    db = await openAudioDb()
    if (db) {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(AUDIO_STORE_NAME, 'readwrite')
        tx.objectStore(AUDIO_STORE_NAME).put({
          slotId,
          name: cleanName,
          type: file.type || 'audio/mpeg',
          data: arrayBuffer,
          updatedAt: Date.now(),
        })
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error || new Error('Could not save clip locally.'))
        tx.onabort = () => reject(tx.error || new Error('Clip save aborted.'))
      })
    }
  } catch {
    // Still cache decoded clip in memory for the current session when IndexedDB is restricted.
  } finally {
    try {
      db?.close?.()
    } catch {
      // Ignore close errors.
    }
  }

  stopActiveSlotSource(slotId)
  customClipsCache[slotId] = {
    name: cleanName,
    rawData: null,
    buffer: decoded,
  }
  return { slotId, name: cleanName }
}

export async function removeCustomClip(slotId) {
  if (!CUSTOM_SLOT_IDS.includes(slotId)) return
  if (customClipLoadPromise) {
    await customClipLoadPromise.catch(() => {})
  }
  modifiedSlots.add(slotId)
  stopActiveSlotSource(slotId)
  customClipsCache[slotId] = null
  let db = null
  try {
    db = await openAudioDb()
    if (!db) return
    await new Promise((resolve, reject) => {
      const tx = db.transaction(AUDIO_STORE_NAME, 'readwrite')
      tx.objectStore(AUDIO_STORE_NAME).delete(slotId)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error)
    })
  } catch {
    // Ignore storage cleanup failure
  } finally {
    try {
      db?.close?.()
    } catch {
      // Ignore close errors.
    }
  }
}

function playDecodedBuffer(slotId, buffer, ctx) {
  stopActiveSlotSource(slotId)
  const src = ctx.createBufferSource()
  src.buffer = buffer
  src.connect(getOutputNode(ctx))
  src.onended = () => {
    if (activeSlotSources[slotId] === src) {
      activeSlotSources[slotId] = null
    }
    try {
      src.disconnect()
    } catch {
      // Ignore disconnect errors.
    }
  }
  activeSlotSources[slotId] = src
  src.start(0)
  src.stop(ctx.currentTime + Math.min(4.0, buffer.duration || 4.0))
}

function playCustomEntry(slotId, entry, ctx) {
  if (entry.buffer) {
    playDecodedBuffer(slotId, entry.buffer, ctx)
    return true
  }
  if (entry.decoding) return true
  if (entry.rawData) {
    entry.decoding = true
    ctx
      .decodeAudioData(entry.rawData.slice(0))
      .then((buf) => {
        if (customClipsCache[slotId] !== entry) return
        entry.buffer = buf
        entry.rawData = null
        entry.decoding = false
        if (isSoundEnabled()) {
          playDecodedBuffer(slotId, buf, ctx)
        }
      })
      .catch(() => {
        if (customClipsCache[slotId] === entry) {
          entry.decoding = false
          entry.rawData = null
        }
      })
    return true
  }
  return false
}

function playSlotOrSynth(slotId, synthFn) {
  if (!isSoundEnabled()) return
  if (!customClipsInitialized) {
    initCustomSoundSlots().catch(() => {})
  }
  const entry = customClipsCache[slotId]
  if (entry) {
    const ctx = getContext()
    if (ctx && playCustomEntry(slotId, entry, ctx)) {
      return
    }
  }
  synthFn()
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
  vol.connect(getOutputNode(ctx))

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
  vol.connect(getOutputNode(ctx))

  src.start(startTime)
  src.stop(startTime + duration + 0.02)
}

// Subtle snappy UI button pop.
export function playClick() {
  playTone({ freq: 520, endFreq: 680, duration: 0.06, type: 'sine', gain: 0.08 })
}

// Crisp arcade chime climbing a major pentatonic scale (C5 -> E6) with combo streaks!
const COMBO_SCALE_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51]
export function playSuccess(combo = 1) {
  const parsed = Number(combo)
  const safeCombo = Number.isFinite(parsed) ? parsed : 1
  const idx = Math.max(0, Math.min(COMBO_SCALE_HZ.length - 1, Math.round(safeCombo) - 1))
  const root = COMBO_SCALE_HZ[idx]
  const upper =
    idx + 2 < COMBO_SCALE_HZ.length
      ? COMBO_SCALE_HZ[idx + 2]
      : root * 1.25
  playTone({ freq: root, duration: 0.11, type: 'triangle', gain: 0.13 })
  playTone({ freq: upper, duration: 0.15, type: 'triangle', gain: 0.13, delay: 0.06 })
  if (safeCombo >= 5) {
    playTone({ freq: root * 2, duration: 0.12, type: 'sine', gain: 0.06, delay: 0.11 })
  }
}

// Funny descending wah-bzzt for wrong sorts or misses (supports custom 'miss' slot).
export function playFail() {
  playSlotOrSynth('miss', () => {
    playTone({ freq: 240, endFreq: 130, duration: 0.22, type: 'sawtooth', gain: 0.1 })
  })
}

// Punchy rubber-stamp thud + paper slap for E-Challan stamps (supports custom 'challan' slot).
export function playChallanStamp() {
  playSlotOrSynth('challan', () => {
    playNoise({ duration: 0.08, filterFreq: 1200, endFreq: 420, gain: 0.14 })
    playTone({ freq: 165, endFreq: 62, duration: 0.14, type: 'square', gain: 0.12 })
    playTone({ freq: 440, endFreq: 310, duration: 0.09, type: 'triangle', gain: 0.08, delay: 0.02 })
  })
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

// Water-splash whoosh feel for Nala Safai Rush & Water Cannon.
export function playSplash() {
  playNoise({ duration: 0.15, filterFreq: 1450, endFreq: 360, filterType: 'bandpass', gain: 0.15 })
  playTone({ freq: 620, endFreq: 260, duration: 0.14, type: 'sine', gain: 0.09 })
  playTone({ freq: 880, endFreq: 1120, duration: 0.11, type: 'triangle', gain: 0.07, delay: 0.07 })
}

// Crisp countdown pip (3, 2, 1, GO!).
export function playCountdownTick(step = 1) {
  if (step === 0 || step === 'GO!') {
    playTone({ freq: 784, duration: 0.16, type: 'triangle', gain: 0.15 })
    playTone({ freq: 1046, duration: 0.2, type: 'triangle', gain: 0.14, delay: 0.06 })
    return
  }
  const freqMap = { 3: 440, 2: 523, 1: 622 }
  playTone({ freq: freqMap[step] || 480, duration: 0.1, type: 'sine', gain: 0.12 })
}

// High-urgency final-5s clock tick.
export function playUrgentTick() {
  playTone({ freq: 920, endFreq: 740, duration: 0.055, type: 'square', gain: 0.05 })
}

// Tire-skid / turbo drift swoosh for Galli Race 3D.
export function playDriftWhoosh() {
  playNoise({ duration: 0.16, filterFreq: 1600, endFreq: 520, filterType: 'bandpass', gain: 0.1 })
  playTone({ freq: 340, endFreq: 210, duration: 0.14, type: 'sawtooth', gain: 0.05 })
}

// Crisp Swachh broom sweep sound for cleanup / soundboard pad.
export function playBroomSweep() {
  playNoise({ duration: 0.18, filterFreq: 1900, endFreq: 750, filterType: 'highpass', gain: 0.1 })
  playTone({ freq: 420, endFreq: 690, duration: 0.12, type: 'triangle', gain: 0.07 })
}

// Celebratory desi dhol-inspired beat + fanfare (supports custom 'victory' slot).
export function playDholCelebration() {
  playSlotOrSynth('victory', () => {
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
  })
}
