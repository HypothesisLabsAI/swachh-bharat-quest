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
**Swachh Bharat Quest** is an original Indian civic-arcade & strategy web game (not a generic endless runner). Players register with any Indian city (8 starter cities + OpenStreetMap Nominatim search), explore **Mera Shehar 3D**, play **6 fast Hinglish mini-games** (*Galli Race 3D*, *Batti Tod Mat*, *Chappal & Challan*, *Gaadiwala Aaya!*, *Nala Safai Rush*, and *Swachh Tamasha*), clear automatic dirt hurdles across **50 hard levels** (zero municipal budget micromanagement), maintain **Daily Swachh Streaks**, and climb dual **City Rankings** and **Top Citizens** leaderboards.

## Roadmap (Update checkmarks as we finish)
- [x] **Milestone 0:** React + Vite + Tailwind setup, welcome screen, and first GitHub push.
- [x] **Milestone 1:** Interactive India map (`src/components/IndiaMap.jsx`) using `react-leaflet` with 4 starter cities (now **8 starter cities** + dynamic custom-city map pins).
- [x] **Milestone 2:** Core Cleanliness Engine (`src/engine/cleanlinessEngine.js`) + civic dilemma / rapid-fire *Swachh Tamasha* quest.
- [x] **Milestone 3:** 50-level XP progression (`src/engine/progressionEngine.js`), **Chappal & Challan** landmark defense (animated sprites + boss + 8 city monuments), **Gaadiwala Aaya!**, **Nala Safai Rush**, **Batti Tod Mat**, and **Galli Race 3D**.
- [x] **Milestone 4:** Firebase Spark Plan integration (Email/Password `@user_id` + Anonymous guest auth, single-doc City & User leaderboards, chunked transactions, hardened `firestore.rules`).
- [x] **Milestone 5:** Open-source docs (`README.md`, `CONTRIBUTING.md`), live Vercel deployment, Desi Soundboard Mixer, `node --test` CI suite, and GitHub Actions workflow.

## Online Competitive Benchmark Scorecard (PM Tracking)
| Benchmark Class | Top Online Reference | Implemented in Swachh Bharat Quest | Next Gap / Candidate (Sprint 8+) |
| :--- | :--- | :--- | :--- |
| **Indian Street Chaos** | `deliverykalesh.org` | City-specific 3D roadside props (ghat diyas, jharokha arches, tech arches, lanterns, tram wires), rival buggy accents/spoilers, Slipstream drafting (`+30`), Chai turbo FOV warp, Near-Miss (`+40`), Pichkari splat, Nimbu Mirchi, VIP Cow honk, E-Challan shots | Dynamic oncoming traffic waves + city-themed weather moods (monsoon mist / golden dusk) |
| **Instant HTML5 Arcade** | Poki / CrazyGames | 30–45s loops, 1-tap `Quick Play Hurdle` CTA, `.sbq-btn-juice` squish/spring feedback, first-3s visual control hints, pentatonic combo pitch curve, `Pause (P/Esc)`, hitstop freeze, floating popups, `Triple-Chappal`, instant `Enter`/`Space` retry | Audio mute/sfx polish on mobile autoplay + ghost personal-best racer marker |
| **Daily Viral Loop** | Wordle / Worldle / Connections | Date-seeded **Aaj Ka Tamasha** (`🟩🟥🟩🟩🟩`), Date-seeded **Gaadiwala Daily Rush** (`♻️`/`⚠️`), Daily 3-Goal Streak (`+150 XP`), `1080×1350` PNG Scorecard with **Daily Streak Legend/Champion badge** | Weekly City Cup reset + shareable friend challenge URL params |

## Current Status & Resume Point
- **Last Updated:** 2027-01-01
- **Active Branch:** `main` (Sprint 7 completed on top of live-verified `e54eee1`: adds city-specific `InstancedMesh` 3D roadside props across all 8 themes, first-3s visual control hints in `Galli Race 3D` & `Chappal & Challan`, pentatonic major-scale combo pitch curve in `soundEngine.js`, Daily Streak badges on the PNG Scorecard, and `tests/appSmoke.test.js` static TDZ hook-order guard).
- **Git State:** Sprint 7 verification in progress — `.env.local` strictly gitignored, zero API keys or private credentials in Git history.
- **Live Cloud Infrastructure:**
  - **Firebase Spark Plan project:** `swachh-bharat-quest` (`asia-south1` Mumbai, Auth `Email/Password` + `Anonymous`, `swachh-web`, `swachh-bharat-quest.vercel.app` Authorized Domain, final tightened `firestore.rules` published with `0` errors).
  - **Vercel Production (`https://swachh-bharat-quest.vercel.app/`):** Auto-deploys `main` with `Live · Firebase`, strict CSP, PNG Scorecard (`Save PNG`), Desi Soundboard Mixer, Daily Seed challenges, and mobile-verified `390×844` layout.
- **Next Milestone / Release Check:**
  - Verify Sprint 7 live on Vercel, then plan **Sprint 8** (dynamic weather/traffic waves, Weekly City Cup reset, or community city PRs via `CONTRIBUTING.md`).
