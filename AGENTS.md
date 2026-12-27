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
8. **Use the Virtual Studio Roles (`.agents/skills/`):** For specialized production tasks (PRD, balancing, UX/art, 3D/backend engineering, code/game/security review, QA, release, growth, or support), activate the matching role skill documented in [`.agents/README.md`](./.agents/README.md).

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
- **Active Branch:** `main` (P0 Firebase security & concurrency sprint from `fix/firebase-p0-hardening` merged and pushed to `origin/main`; `.env.local` remains safely gitignored).
- **Git State:** Clean on `main`; Vercel auto-deploys from `origin/main`.
- **Live Cloud Infrastructure:**
  - **Firebase Spark Plan project:** `swachh-bharat-quest` (`asia-south1` Mumbai, Auth `Email/Password` + `Anonymous`, `swachh-web`, `swachh-bharat-quest.vercel.app` Authorized Domain, hardened P0 `firestore.rules` published cleanly with 0 warnings/errors).
  - **Vercel Production (`https://swachh-bharat-quest.vercel.app/`):** Auto-deploying `main` with `Live · Firebase`, hardened CSP headers, Firestore `runTransaction`, and `Login to Sync`.
- **Verified (P0 Security & Concurrency Sprint):**
  - `npm run build` passed (`110 modules`, `818ms`, main chunk `293.46 kB` / `92.18 kB` gzip).
  - `slugifyCity()` / `buildCustomCity()` verified on Hindi `"जयपुर"` (`city-2226019910`), long names (`len: 40`), and `""`.
  - Live `http://localhost:5173/` **5/5 PASS** (`0` console errors, `0/41` failed requests): Guest `Login to Sync (1)` → `@studio_qa_7394` login → Firestore `runTransaction` sync (`Jaipur` `500 → 1000` pts / `1 → 2` games, `@studio_qa_7394` `500 → 1000`) → Logout clears `pendingEvents` (`All Synced`).
- **Next Steps (from Virtual Studio Board):**
  1. **P1 (Balance & Fairness):** Fix `MayorRank` cap (`3★` single-city limit), make auto-hurdles reward `+75 Bounty XP` (pause mid-game), smooth `L25–L50` XP curve, and persist/hydrate `cityStates`.
  2. **P2 (Arcade Feel & WebGL Fixes):** Dispose Three.js geometries/materials/textures cleanly, fix `1.9:1` mobile canvas aspect ratio, upgrade `Gaadiwala Aaya!`, `Nala Safai Rush`, `Swachh Tamasha`, `Chappal & Challan`, and add procedural `soundEngine.js` desi foley.
  3. **P3 (Growth & Docs):** Add `npm run validate:cities`, Player FAQ in `README.md`, and Hinglish Shehar-vs-Shehar viral sharing.
