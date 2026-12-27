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
- [ ] **Milestone 5:** Polish `README.md`, write `CONTRIBUTING.md` (how to add a city via PR), and deploy free on Vercel or Firebase Hosting.

## Current Status & Resume Point
- **Last Updated:** 2026-12-27
- **Active Branch:** Ready to start **Milestone 5** on `docs/readme-contributing-deploy` (branched from `main` after merging Milestones 0–4).
- **Git State:** Milestones 0, 1, 2, 3, and 4 are committed, merged into `main`, and pushed to `origin/main`.
- **Verified:**
  - `npm install firebase` succeeded (`0 vulnerabilities`).
  - `npm run build` passes cleanly (`90 modules`).
  - Live browser test on `http://localhost:5173/` (after restarting Vite with `--force`) confirmed zero console/overlay errors, `Preview · Local Mode` leaderboard, queuing 2 Jaipur missions, `Sync Batch (2)` flushing in 1 batched write (`Jaipur` climbed `#3 → #2`, `85/100`, `L5`, `2` missions, `1` landmark), `localStorage` persistence across reload, and `Reset Board`.
- **Current Architecture & Key Files:**
  - `src/data/cities/*.json` — modular city data (`jaipur.json`, `indore.json`, `varanasi.json`, `pune.json`) with `coordinates`, `stats`, `landmark`, and `dilemmas`.
  - `src/data/cities/index.js` — auto-loads all `*.json` files via `import.meta.glob('./*.json', { eager: true })`, exports 5-level `CLEANLINESS_LEVELS`, `getCleanlinessTier(score)`, and `getNextLevelInfo(score)`.
  - `src/engine/cleanlinessEngine.js` — pure JS engine with dilemma logic, landmark unlock/restore, **7 AM Kachra Gaadi** data & scoring, and `resetCityState`.
  - `src/services/firebase.js` — Spark Plan Firebase initialization reading `VITE_FIREBASE_*` env vars, auto-detects `isFirebaseConfigured`, and runs `ensureAnonymousPlayer()`.
  - `src/services/leaderboardService.js` — single-document national leaderboard (`leaderboards/national` via `onSnapshot`), atomic batched writes (`writeBatch` to `players/{uid}/batches/*` + `leaderboards/national`), and seamless `localStorage` preview fallback.
  - `src/components/IndiaMap.jsx` — `react-leaflet` map using free OpenStreetMap tiles with live 5-level color-coded markers, tooltips, and legend.
  - `src/components/CityStatsPanel.jsx` — city pills with level badges, `L1–L5` visual stepper, live stats bars with delta badges, population, budget, and quest checklist.
  - `src/components/DilemmaCard.jsx` — playable **Ward Panchayat Dilemma** card with outcome summary and **Reset** button.
  - `src/components/LandmarkRestoration.jsx` — 3-stage inline SVG **Swachhata Landmark Restoration** scene.
  - `src/components/KachraGaadiQuest.jsx` — playable timed **7 AM Kachra Gaadi** sorting quest.
  - `src/components/LeaderboardPanel.jsx` — live ranked national leaderboard with `Sync Batch (N)` button, anonymous player label, mode badge, and `Reset Board` (in local mode).
  - `.env.example` & `firestore.rules` — contributor setup template and starter Spark Plan Firestore security rules.
  - `src/App.jsx` — connects all components, manages `cityStates`, quest tabs, anonymous auth, leaderboard subscription, and batched mission sync queue.
- **Exact Next Steps to Pick Up Here:**
  1. Confirm we are on `docs/readme-contributing-deploy`.
  2. Complete **Milestone 5:** Polish `README.md`, write `CONTRIBUTING.md` (how to add a city via PR), and add free deployment config (`vercel.json` or `firebase.json` + steps).
