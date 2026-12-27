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
- [ ] **Milestone 4:** Firebase Spark Plan integration (anonymous auth, batched mission writes, and a live single-document national city leaderboard).
- [ ] **Milestone 5:** Polish `README.md`, write `CONTRIBUTING.md` (how to add a city via PR), and deploy free on Vercel or Firebase Hosting.

## Current Status & Resume Point
- **Last Updated:** 2026-12-27
- **Active Branch:** Ready to start **Milestone 4** on `feat/firebase-leaderboard` (branched from `main` after merging Milestones 0, 1, 2, and 3).
- **Git State:** Milestones 0, 1, 2, and 3 are committed, merged into `main`, and pushed to `origin/main`.
- **Verified:**
  - `npm run build` passes cleanly (`69 modules`).
  - `cleanlinessEngine.js` checks pass (`Jaipur`: `68 → 76 → 85 → 93`, landmark unlock/restore, EV tipper scoring, reset).
  - Live browser test on `http://localhost:5173/` confirmed zero console errors, all 5 levels on map legend & stepper, Jaipur Stage 0 → 1 → 2 landmark SVG restoration (`L5 Swachh Champion`), and **7 AM Kachra Gaadi** timed sorting quest (`3/4` sorted, tips, live stats & budget updates).
- **Current Architecture & Key Files:**
  - `src/data/cities/*.json` — modular city data (`jaipur.json`, `indore.json`, `varanasi.json`, `pune.json`) with `coordinates`, `stats` (`population`, `cleanlinessScore`, `wasteSegregationRate`, `waterConservationScore`, `publicParticipation` shown as **Civic Sense**, `budgetLakhs`), `landmark`, and `dilemmas`.
  - `src/data/cities/index.js` — auto-loads all `*.json` files via `import.meta.glob('./*.json', { eager: true })`, exports 5-level `CLEANLINESS_LEVELS`, `getCleanlinessTier(score)` (`L1 Crisis Zone` → `L5 Swachh Champion`), and `getNextLevelInfo(score)`.
  - `src/engine/cleanlinessEngine.js` — pure JS engine with dilemma logic, `getLandmarkStatus`, `restoreLandmark`, `KACHRA_GAADI_STRATEGIES`, `KACHRA_GAADI_ITEMS`, `applyKachraGaadiResult`, and `resetCityState`.
  - `src/components/IndiaMap.jsx` — `react-leaflet` map using free OpenStreetMap tiles with live 5-level color-coded `CircleMarker` pins, hover tooltips (`Level X: Label`), and 5-level legend.
  - `src/components/CityStatsPanel.jsx` — city pills with level badges, `L1–L5` visual stepper, points-to-next-level text, live stats bars with `+`/`-` delta badges, population, budget, and per-city quest progress pills (`Dilemma`, `Landmark`, `Kachra Gaadi`).
  - `src/components/DilemmaCard.jsx` — playable **Ward Panchayat Dilemma** card with outcome summary and **Reset** button.
  - `src/components/LandmarkRestoration.jsx` — 3-stage inline SVG **Swachhata Landmark Restoration** scene (`Needs Cleanup First`, `Ready to Restore`, `Restored Pride`).
  - `src/components/KachraGaadiQuest.jsx` — playable timed **7 AM Kachra Gaadi** quest (choose *Standard Bell Van* or *EV Twin-Bin Tipper*, sort 4 waste items in 20s into Wet/Dry/Hazardous bins with instant tips).
  - `src/App.jsx` — manages per-city `cityStates`, quest switcher tabs (`Ward Dilemma`, `Landmark`, `7 AM Kachra Gaadi`), and wires all handlers cleanly.
- **Exact Next Steps to Pick Up Here:**
  1. Confirm we are on `feat/firebase-leaderboard`.
  2. Begin **Milestone 4:** Firebase Spark Plan integration (anonymous auth, batched mission writes, and a live single-document national city leaderboard). (Needs user's free Firebase project config keys in `.env.local` or a local fallback mode until they paste them.)
