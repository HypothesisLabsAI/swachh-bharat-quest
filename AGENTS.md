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
- **Active Branch:** `main` (Milestones 0–5 and **Pre-Monsoon Nala Blitz** are all merged and pushed to `origin/main`).
- **Git State:** Clean — **Pre-Monsoon Nala Blitz** (`feat/nala-blitz-quest`) is committed, merged into `main`, and pushed to GitHub.
- **Verified:**
  - `npm run build` passes cleanly (`91 modules`).
  - Engine + live browser test on `http://localhost:5173/` verified `Varanasi` optimal `4/4` clear (`49 → 56`, `L2 → L3`, Water `38 → 52`, Budget `₹420L → ₹385L`, shield icon, progress pill, and `Sync Batch (1)` queued) with zero console/overlay errors.
  - Fixed a post-completion double-subtraction display bug on `remainingBudget` in `NalaBlitzQuest.jsx`.
- **Current Architecture & Key Files:**
  - `src/data/cities/*.json` — modular city data (`jaipur.json`, `indore.json`, `varanasi.json`, `pune.json`) with `coordinates`, `stats`, `landmark`, and `dilemmas`.
  - `src/data/cities/index.js` — auto-loads all `*.json` files via `import.meta.glob('./*.json', { eager: true })`, exports 5-level `CLEANLINESS_LEVELS`, `getCleanlinessTier(score)`, and `getNextLevelInfo(score)`.
  - `src/engine/cleanlinessEngine.js` — pure JS engine with dilemma logic, landmark unlock/restore, **7 AM Kachra Gaadi** data & scoring, **Pre-Monsoon Nala Blitz** drains/actions/scoring, and `resetCityState`.
  - `src/services/firebase.js` — Spark Plan Firebase initialization reading `VITE_FIREBASE_*` env vars, auto-detects `isFirebaseConfigured`, and runs `ensureAnonymousPlayer()`.
  - `src/services/leaderboardService.js` — single-document national leaderboard (`leaderboards/national` via `onSnapshot`), atomic batched writes (`writeBatch` to `players/{uid}/batches/*` + `leaderboards/national`), and seamless `localStorage` preview fallback.
  - `src/components/*.jsx` — `IndiaMap`, `CityStatsPanel`, `DilemmaCard`, `LandmarkRestoration`, `KachraGaadiQuest`, `NalaBlitzQuest`, `LeaderboardPanel`.
  - `.env.example`, `firestore.rules`, `vercel.json`, `README.md`, `CONTRIBUTING.md` — open-source setup, Spark Plan rules, contributor PR guide, and free Vercel deployment config.
- **Exact Next Steps to Pick Up Here:**
  1. Deploy live for free on Vercel (`https://vercel.com/new` → import `swachh-bharat-quest`) or Firebase Hosting (`firebase init hosting && firebase deploy`).
  2. Optional anytime: copy `.env.example` to `.env.local` (and add env vars in Vercel) with real Firebase Spark Plan keys to flip the leaderboard from Local Mode to Live Firebase!
  3. More future enhancements: add more cities via PR (see `CONTRIBUTING.md`), add a second dilemma per city, update `README.md` / `CONTRIBUTING.md` to highlight **Pre-Monsoon Nala Blitz**, or add Vitest unit tests for `cleanlinessEngine.js`.
