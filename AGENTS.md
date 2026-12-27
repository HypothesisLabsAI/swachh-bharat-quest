# Swachh Bharat Quest — Agent Mentor & Project Rules

## Your Role
Act as a patient, step-by-step coding mentor. The developer is a beginner building this open-source project to learn and add to their resume.

## Working Style Rules
1. **One Milestone at a Time:** Never build multiple milestones at once. Finish the current milestone, let the user test it on `localhost:5173`, and wait for their go-ahead before moving to the next one.
2. **Explain Every Change:** After creating or editing files, briefly explain what each file does in 1–2 simple sentences so the user can confidently explain the codebase in interviews.
3. **Git Workflow Coach:** Before starting a new milestone, remind the user to create a feature branch (e.g., `git checkout -b feat/india-map`). After testing, give them the exact `git add`, `git commit`, and `git push` commands to save their progress.
4. **Beginner-Friendly Stack:** Use plain JavaScript (no TypeScript), React, Vite, and Tailwind CSS. Keep code modular and readable.
5. **100% Free-Tier Constraint:** Never use paid APIs. Use Leaflet + OpenStreetMap/GeoJSON for the map (no Google Maps API) and Firebase Spark Plan later with batched writes and single-document leaderboards.
6. **Open-Source Design:** Keep all city data modular inside `src/data/cities/*.json` so community contributors can add their own cities via Pull Requests.
7. **Keep Resume Point Current:** After completing each milestone or handoff, update the **Current Status & Resume Point** section below with the active branch, commit/push state, completed files, and exact next step so the next session can pick up seamlessly.

## Game Concept
**Swachh Bharat Quest** is an original Indian civic-strategy web game (not a generic endless runner). Players clean Indian cities across 5 Cleanliness Levels while handling real-life challenges: lack of civic sense, poor waste segregation, informal waste workers, tight municipal budgets, political interference, and monsoon spikes.

## Roadmap (Update checkmarks as we finish)
- [x] **Milestone 0:** React + Vite + Tailwind setup, welcome screen, and first GitHub push.
- [x] **Milestone 1:** Interactive India map (`src/components/IndiaMap.jsx`) using `react-leaflet` with 4 starter cities (`jaipur.json`, `indore.json`, `varanasi.json`, `pune.json`), color-coded markers, and a clickable city stats side panel.
- [x] **Milestone 2:** Core Cleanliness Engine (`src/engine/cleanlinessEngine.js`) + playable **Ward Panchayat Dilemma** decision-card quest that updates Cleanliness, Civic Sense, and Budget.
- [x] **Milestone 3:** 5-Level visual progression, **Swachhata Landmark Restoration**, and a tactical **7 AM Kachra Gaadi** or **Pre-Monsoon Nala Blitz** quest.
- [x] **Milestone 4:** Firebase Spark Plan integration (anonymous auth, batched mission writes, and a live single-document national city leaderboard).
- [x] **Milestone 5:** Polish `README.md`, write `CONTRIBUTING.md` (how to add a city via PR), and deploy free on Vercel or Firebase Hosting.

## Current Status & Resume Point
- **Last Updated:** 2026-12-27
- **Active Branch:** `main` (all milestones + **Unified 6-Game Hinglish Arcade, 3D City Hub, 50 Levels, OSM City Search, and Bundle Optimization** merged and pushed to `origin/main`).
- **Git State:** Clean on `main`.
- **Verified:**
  - `npm run build` passed (`108 modules`, `1.48s`): main JS chunk dropped **84%** (`1,623 kB → 262 kB`), CSS dropped **25%** (`66 kB → 49 kB`), all 6 games & map lazy-loaded!
  - Schema check verified **zero** legacy `budgetLakhs`/`costLakhs`/`dilemmas` fields across all 8 city JSONs and `buildCustomCity()`.
  - Confirmed zero user-facing `"kalesh"` strings remain; main header decluttered (`Horn` stays inside `Galli Race 3D` only).
  - Live browser check on `http://localhost:5173/` verified HTTP `200`, zero console/overlay errors, zero failed requests, and smooth lazy-loading of all 7 arcade tabs (`Mera Shehar 3D`, `Galli Race 3D`, `Batti Tod Mat`, `Chappal & Challan`, `Gaadiwala Aaya!`, `Nala Safai Rush`, `Swachh Tamasha`).
- **Next Steps:**
  1. **Dual Rankings** (Individual player rankings per mini-game + National City rankings combining player scores & 50-level cleanliness!).
  2. **Optional polish:** Remove `⚡ Spawn Dirt Hurdle` debug button, rename internal `SwachhKaleshGame.jsx`/`swachhKaleshConfig.js` to `GalliRace3D`, update `README.md`/`CONTRIBUTING.md` for the new schema, or add **Custom Indian Meme Soundboard Mixer**.
  3. Deploy live free on Vercel (`https://vercel.com/new` → import `swachh-bharat-quest`).
