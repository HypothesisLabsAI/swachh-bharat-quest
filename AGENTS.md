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
- [ ] **Milestone 3:** 5-Level visual progression, **Swachhata Landmark Restoration**, and a tactical **7 AM Kachra Gaadi** or **Pre-Monsoon Nala Blitz** quest.
- [ ] **Milestone 4:** Firebase Spark Plan integration (anonymous auth, batched mission writes, and a live single-document national city leaderboard).
- [ ] **Milestone 5:** Polish `README.md`, write `CONTRIBUTING.md` (how to add a city via PR), and deploy free on Vercel or Firebase Hosting.

## Current Status & Resume Point
- **Last Updated:** 2026-12-27
- **Active Branch:** Ready to start **Milestone 3** on `feat/levels-and-quests` (branched from `main` after merging Milestones 0, 1, and 2).
- **Git State:** Milestones 0, 1, and 2 are committed, merged into `main`, and pushed to `origin/main`.
- **Verified:**
  - `npm run build` passes cleanly (`67 modules`).
  - `cleanlinessEngine.js` checks pass (immutable updates, `0–100` score clamping, affordability check, dilemma completion, reset).
  - Live browser test on `http://localhost:5173/` confirmed zero console errors, Jaipur (`68 → 76`, orange → green marker, reset works), and Varanasi (`49 → 61`, red → orange marker).
- **Current Architecture & Key Files:**
  - `src/data/cities/*.json` — modular city data (`jaipur.json`, `indore.json`, `varanasi.json`, `pune.json`) with `coordinates`, `stats` (`population`, `cleanlinessScore`, `wasteSegregationRate`, `waterConservationScore`, `publicParticipation` shown as **Civic Sense**, `budgetLakhs`), and `dilemmas` (1 starter dilemma per city).
  - `src/data/cities/index.js` — auto-loads all `*.json` files via `import.meta.glob('./*.json', { eager: true })` and exports `getCleanlinessTier(score)` (`Clean` 75+ green, `Progressing` 55–74 saffron, `Needs Action` <55 red).
  - `src/engine/cleanlinessEngine.js` — pure JS game engine (`createInitialCityStates`, `canAffordChoice`, `getNextDilemma`, `applyDilemmaChoice`, `formatEffectList`, `resetCityState`).
  - `src/components/IndiaMap.jsx` — `react-leaflet` map using free OpenStreetMap tiles with live color-coded `CircleMarker` pins, hover tooltips, and cleanliness legend (`430px` tall on desktop).
  - `src/components/CityStatsPanel.jsx` — city switcher pills (with resolved checkmarks), tier badge, live stats bars with `+`/`-` delta badges, population, budget, and `resolved` counter.
  - `src/components/DilemmaCard.jsx` — playable **Ward Panchayat Dilemma** card with cost/effect previews, low-budget button disabling, outcome summary, and **Reset** button.
  - `src/App.jsx` — manages per-city `cityStates` in React state and connects `IndiaMap`, `DilemmaCard`, and `CityStatsPanel`.
- **Exact Next Steps to Pick Up Here:**
  1. Confirm we are on `feat/levels-and-quests`.
  2. Begin **Milestone 3:** 5-Level visual progression, **Swachhata Landmark Restoration**, and a tactical **7 AM Kachra Gaadi** or **Pre-Monsoon Nala Blitz** quest.
