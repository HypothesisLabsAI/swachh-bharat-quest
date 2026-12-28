import { useEffect, useRef, useState } from 'react'
import {
  getCustomClipSlots,
  getMasterVolume,
  initCustomSoundSlots,
  playBroomSweep,
  playChallanStamp,
  playCowMoo,
  playDholCelebration,
  playFail,
  playHorn,
  playTurboWhistle,
  removeCustomClip,
  saveCustomClip,
  setMasterVolume,
} from '../services/soundEngine'

const DESI_PADS = [
  { id: 'dhol', icon: '🥁', label: 'Dhol Beat', play: () => playDholCelebration() },
  { id: 'horn', icon: '📯', label: 'Horn OK', play: () => playHorn() },
  { id: 'cow', icon: '🐄', label: 'VIP Moo', play: () => playCowMoo() },
  { id: 'challan', icon: '🩴', label: '₹500 Stamp', play: () => playChallanStamp() },
  { id: 'chai', icon: '☕', label: 'Chai Turbo', play: () => playTurboWhistle() },
  { id: 'broom', icon: '🧹', label: 'Swachh Sweep', play: () => playBroomSweep() },
]

const CUSTOM_SLOTS = [
  {
    id: 'victory',
    title: 'Victory / Level Up',
    hint: 'Replaces Dhol celebration',
    test: () => playDholCelebration(),
  },
  {
    id: 'challan',
    title: 'E-Challan Stamp',
    hint: 'Replaces stamp hit',
    test: () => playChallanStamp(),
  },
  {
    id: 'miss',
    title: 'Oops / Wrong Sort',
    hint: 'Replaces fail buzz',
    test: () => playFail(),
  },
]

function SoundboardModal({ soundEnabled, onToggleSound, onClose }) {
  const dialogRef = useRef(null)
  const [volume, setVolume] = useState(() => Math.round(getMasterVolume() * 100))
  const [slots, setSlots] = useState(() => getCustomClipSlots())
  const [busySlot, setBusySlot] = useState('')
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    dialogRef.current?.focus()
  }, [])

  useEffect(() => {
    let active = true
    initCustomSoundSlots().then((loaded) => {
      if (active) setSlots(loaded)
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  function handleVolumeChange(val) {
    const nextPct = Math.max(0, Math.min(100, Number(val) || 0))
    setVolume(nextPct)
    setMasterVolume(nextPct / 100)
  }

  async function handleFileSelect(slotId, file) {
    if (!file || busySlot) return
    setBusySlot(slotId)
    setError('')
    setStatus('')
    try {
      const saved = await saveCustomClip(slotId, file)
      setSlots(getCustomClipSlots())
      setStatus(`Saved "${saved.name}" locally for ${slotId}!`)
    } catch (err) {
      setError(err?.message || 'Could not load audio file.')
    } finally {
      setBusySlot('')
    }
  }

  async function handleResetSlot(slotId) {
    if (busySlot) return
    setBusySlot(slotId)
    setError('')
    try {
      await removeCustomClip(slotId)
      setSlots(getCustomClipSlots())
      setStatus(`Reset ${slotId} slot to built-in Web Audio SFX.`)
    } finally {
      setBusySlot('')
    }
  }

  return (
    <div
      className="fixed inset-0 z-[950] flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Desi Meme Soundboard & Audio Mixer"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="my-auto max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border-[3px] border-ink bg-white p-5 shadow-[8px_8px_0_#1F2A24] focus:outline-none sm:p-6"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-block rounded-lg border-2 border-ink bg-saffron px-2.5 py-0.5 text-[10px] font-black uppercase text-ink">
              🎛️ Zero-Copyright Web Audio Mixer
            </span>
            <h2 className="mt-1.5 text-2xl font-black text-emerald-india">
              Desi Soundboard &amp; SFX
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close soundboard mixer"
            className="cursor-pointer rounded-xl border-2 border-ink bg-cream px-2.5 py-1 text-sm font-black text-ink hover:bg-red-100"
          >
            ×
          </button>
        </div>

        {/* Master Volume & Mute Control */}
        <div className="mt-4 rounded-2xl border-2 border-ink/20 bg-cream p-3.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="sbq-master-vol" className="text-xs font-black uppercase text-ink">
              Master Volume: {volume}%
            </label>
            <button
              type="button"
              onClick={onToggleSound}
              className={`cursor-pointer rounded-full border-2 border-ink px-3 py-1 text-[11px] font-black ${
                soundEnabled ? 'bg-emerald-india text-white' : 'bg-red-100 text-red-700'
              }`}
            >
              {soundEnabled ? '🔊 Sound ON' : '🔇 Muted'}
            </button>
          </div>
          <input
            id="sbq-master-vol"
            type="range"
            min={0}
            max={100}
            value={volume}
            onChange={(e) => handleVolumeChange(e.target.value)}
            className="mt-2 w-full accent-emerald-india cursor-pointer"
          />
          {!soundEnabled && (
            <p className="mt-2 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-ink/80">
              🔇 Sound is muted — unmute above to preview pads &amp; custom clips.
            </p>
          )}
        </div>

        {/* Playable Desi Meme SFX Pads */}
        <div className="mt-4">
          <p className="mb-2 text-[11px] font-black uppercase tracking-wider text-ink/65">
            Instant Desi SFX Pads
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {DESI_PADS.map((pad) => (
              <button
                key={pad.id}
                type="button"
                onClick={pad.play}
                className="cursor-pointer rounded-xl border-2 border-ink bg-cream px-2.5 py-2 text-xs font-black text-ink shadow-[2px_2px_0_#111] transition-transform hover:-translate-y-0.5 hover:bg-saffron active:scale-95"
              >
                {pad.icon} {pad.label}
              </button>
            ))}
          </div>
        </div>

        {/* 100% Client-Side Custom Meme Uploads */}
        <div className="mt-4 rounded-2xl border-2 border-ink/20 bg-cream/60 p-3.5">
          <p className="text-[11px] font-black uppercase tracking-wider text-ink/80">
            Custom Browser Meme Slots (Max 1.5 MB · Local Only)
          </p>
          <p className="mt-0.5 text-[10px] font-semibold text-ink/65">
            Upload your own .mp3 / .wav clips (capped at 4s). Saved strictly in your browser&apos;s IndexedDB — never uploaded!
          </p>

          <div className="mt-3 space-y-2.5">
            {CUSTOM_SLOTS.map((slot) => {
              const activeClip = slots[slot.id]
              return (
                <div
                  key={slot.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink/20 bg-white px-3 py-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-black text-ink">{slot.title}</div>
                    <div className="truncate text-[10px] font-semibold text-ink/60">
                      {activeClip ? `🎵 ${activeClip.name}` : slot.hint}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={slot.test}
                      className="cursor-pointer rounded-lg border border-ink bg-emerald-50 px-2 py-1 text-[10px] font-black text-emerald-india hover:bg-emerald-100"
                    >
                      ▶ Test
                    </button>
                    <label
                      className={`rounded-lg border border-ink px-2 py-1 text-[10px] font-black ${
                        busySlot === slot.id
                          ? 'cursor-wait bg-amber-100 text-ink/60'
                          : 'cursor-pointer bg-saffron text-ink hover:bg-amber-300'
                      }`}
                    >
                      {busySlot === slot.id ? 'Loading...' : 'Upload'}
                      <input
                        type="file"
                        accept="audio/*"
                        disabled={Boolean(busySlot)}
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0]
                          e.target.value = ''
                          handleFileSelect(slot.id, file)
                        }}
                      />
                    </label>
                    {activeClip && (
                      <button
                        type="button"
                        disabled={Boolean(busySlot)}
                        onClick={() => handleResetSlot(slot.id)}
                        className="cursor-pointer rounded-lg border border-ink bg-red-50 px-2 py-1 text-[10px] font-black text-red-700 hover:bg-red-100 disabled:opacity-50"
                        aria-label={`Remove custom clip for ${slot.title}`}
                      >
                        ×
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {status && (
          <div className="mt-3 rounded-xl border-2 border-emerald-400 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
            {status}
          </div>
        )}
        {error && (
          <div className="mt-3 rounded-xl border-2 border-red-400 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
            {error}
          </div>
        )}
      </div>
    </div>
  )
}

export default SoundboardModal
