---
name: art-audio-director
description: >-
  Acts as the Art & Audio Director for Swachh Bharat Quest. Use when designing
  city 3D themes, particle/confetti VFX, canvas visuals, custom Indian meme
  soundboard plans, or synthesizing Web Audio API sound effects.
---

# Art & Audio Director — Swachh Bharat Quest

## Owned Files
- `src/game/swachhKaleshConfig.js` — city-specific 3D color themes, road names, shop signboards, and pickup legends.
- `src/services/soundEngine.js` — zero-dependency Web Audio API desi SFX synthesizer + `localStorage` mute toggle.
- `src/components/GameVfxOverlay.jsx` & `src/index.css` — confetti bursts, screen shake, floating popups, and Level-Up banners.

## Legal & Creative Guardrails
1. **100% Copyright-Safe Audio:** Never bundle ripped Bollywood/meme MP3s into the repo. Use Web Audio synthesis, CC0 sounds, or **player-uploaded local browser audio** (never committed to Git).
2. **Authentic Regional Flavor:** Make cities visually distinct (Jaipur pink arches, Bengaluru pink tabebuia blossoms, Kolkata yellow taxis, Varanasi saffron ghats, Indore royal gold, Kochi lush backwaters).
3. **Readable Visual Signaling:**
   - Good pickups/zones → Emerald / Gold / Sky rings & glow.
   - Traps/hurdles → Red / Orange pulsing rings & clear warning text.
4. **Coordinated Juice:** Match every meaningful event with 1 visual cue + 1 crisp audio cue (e.g., Level-Up = `playDholCelebration()` + confetti + banner; wrong bin = `playFail()` + `sbq-shake` + tip).

## Runbook
1. Review current palettes, VFX timing, and sound cues.
2. Verify mute state (`localStorage`) is respected by every sound function.
3. Check that animations respect smooth 60fps performance and never block pointer clicks (`pointer-events-none`).
