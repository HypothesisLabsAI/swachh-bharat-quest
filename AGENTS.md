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
- **Active Branch:** `main` (all milestones, **6-Game Hinglish Arcade**, **3D City Hub**, **50 Levels**, **Auto Hurdles**, **In-Game Instructions**, **Tight `@user_id` Auth**, and **Dual Leaderboards** merged and pushed to `origin/main`).
- **Git State:** Clean on `main`.
- **Verified:**
  - `npm run build` passed cleanly (`111 modules`, `908ms`, main chunk `282.59 kB`).
  - Zero `Spawn Dirt Hurdle` buttons remain; live auto-hurdles fired every `45s` & post-game (`Rush-Hour Litter & Signal Chaos!`, `Legacy Waste Flare-Up!`).
  - Live browser test on `http://localhost:5173/` verified zero console/overlay errors, `How to Play` toggle across modes, registering `@aarav_jpr` (Full Name, User ID, Email, Home City `Jaipur`, strong password), playing `Swachh Tamasha` (`L4 → L5/50`, `300 pts`), `Sync Batch (1)` updating BOTH **`🏙️ City Rankings`** (`Jaipur` Citizen Pts `300`) and **`👤 Top Citizens`** (`@aarav_jpr` `🥇 #1`, filterable by game), plus clean `Logout` & re-`Login`.
- **Security Note:** Uses Firebase Auth (salted scrypt) when `.env.local` keys are set, and Web Crypto **PBKDF2-SHA256 (`120,000` rounds) + random 16-byte salt + constant-time comparison + 5-try/30s lockout + generic errors** in local preview mode. No plaintext passwords are ever stored. For production multi-user security, configure `.env.local` with Firebase Spark Plan keys and deploy `firestore.rules`.
- **Next Steps:**
  1. Optional: configure real `.env.local` Firebase keys for live multi-user cloud auth & leaderboards and deploy `firestore.rules`.
  2. Update `README.md` & `CONTRIBUTING.md` to document the 6-game Hinglish arcade, auth, and budget-free JSON schema.
  3. Deploy live free on Vercel (`https://vercel.com/new` → import `HypothesisLabsAI/swachh-bharat-quest`).
