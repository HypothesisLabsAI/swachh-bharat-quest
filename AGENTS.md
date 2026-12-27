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
- **Active Branch:** `main` (all milestones, **6-Game Hinglish Arcade**, **3D City Hub**, **50 Levels**, **Auto Hurdles**, **In-Game Instructions**, **Register City Search**, **One-City Membership Lock**, **Tight `@user_id` Auth**, and **Dual Leaderboards** merged and pushed to `origin/main`).
- **Git State:** Clean on `main`.
- **Verified:**
  - `npm run build` passed cleanly (`110 modules`, `799ms`, main chunk `283.87 kB`).
  - All 18 popular Indian cities verified positive (`0–100`) after fixing signed right-shift (`>>` → `>>>`) in `buildCustomCity()`.
  - Live browser test on `http://localhost:5173/` verified zero console/overlay errors, **no search bar on main dashboard**, registering `@riya_bpl` with searched city **Bhopal** auto-creating its `Mera Shehar 3D` hub, 6 unlocked games, map pin, and leaderboard row, **strict one-city lock** when visiting **Jaipur** (`👀 Visiting Jaipur (View Only)` banner + all 6 game tabs `🔒` + `Back to Bhopal →`), and `Swachh Tamasha` (`400 pts`) syncing **Bhopal** (`#2`) and **`@riya_bpl`** (`🥇 #1`).
- **Live URL:** `https://swachh-bharat-quest.vercel.app/` (deployed free on Vercel from `main`; HTTP `200`, zero console/network errors).
- **Next Steps:**
  1. Optional: configure real `.env.local` Firebase keys (and mirror them in Vercel **Settings → Environment Variables**) for live multi-user cloud auth & leaderboards, and deploy `firestore.rules`.
  2. Future community PR ideas: custom Indian meme soundboard mixer, more starter cities (`src/data/cities/*.json`), more scenarios in `Swachh Tamasha`, and Vitest unit tests.
