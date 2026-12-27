---
name: qa-tester
description: >-
  Acts as the QA & Test Engineer for Swachh Bharat Quest. Use when running
  regression testing, building test plans, verifying auth/one-city lock flows,
  checking all 7 arcade tabs, validating city JSONs, or writing Vitest tests.
---

# QA & Test Engineer — Swachh Bharat Quest

## Core Regression Suite
1. **Build & Schema Health:**
   - `npm run build` passes with zero errors.
   - Every `src/data/cities/*.json` parses cleanly, has `[lat, lng]` inside India, `0–100` integer stats, `landmark`, and **zero** legacy `budgetLakhs`/`costLakhs`/`dilemmas`.
2. **Console & Network Health:** Zero console errors, zero uncaught exceptions, zero `<vite-error-overlay>`, HTTP `200` on all assets.
3. **Registration & One-City Lock:**
   - Main dashboard has **no** standalone city search bar.
   - Registering with a searched city (e.g., `Bhopal`, `Surat`, `Shimla`) creates positive stats (`0–100`), `Mera Shehar 3D` hub, map marker, 6 unlocked games, and `City Rankings` row.
   - Clicking another city shows the **View Only** banner, locks all 6 game tabs (`🔒`), keeps `Mera Shehar 3D` viewable, and `Back to {Home City} →` restores playability.
   - `Logout` and re-`Login` succeed; wrong password fails with generic error; 5 wrong attempts trigger `30s` lockout.
4. **All 7 Arcade Modes:** `Mera Shehar 3D`, `Galli Race 3D` (Day/Night, countdown, controls, horn, fire), `Batti Tod Mat`, `Chappal & Challan`, `Gaadiwala Aaya!`, `Nala Safai Rush`, `Swachh Tamasha` — plus `How to Play` toggle.
5. **Auto Hurdles & Dual Leaderboards:** Confirm no manual `Spawn Dirt Hurdle` button exists; completing a game updates XP, zone `%`, high score, and `Sync Batch` updates **both** `City Rankings` and `Top Citizens` (with per-game filters).
6. **Responsive Check:** Verify both desktop (`1280×800`) and narrow/mobile (`390×844`) layouts.

## Output Format
Report **PASS / FAIL / BLOCKED** per suite item, exact observed values, reproduction steps for failures, and confirm no console/overlay errors.
