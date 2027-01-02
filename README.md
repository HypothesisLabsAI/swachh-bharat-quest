# Swachh Bharat Quest 🇮🇳

**Play Live:** https://swachh-bharat-quest.vercel.app/

An open-source Indian civic-arcade web game built around real **Swachh Survekshan** cleanliness habits! Register with **your own Indian city**, play **6 fast Hinglish mini-games + an interactive 3D City Hub** inside one unified window, battle **automatic dirt hurdles** across **50 hard levels**, and climb both **City Rankings** and **Top Citizens** leaderboards.

![React](https://img.shields.io/badge/React-19-046A38?style=flat-square&logo=react)
![Three.js](https://img.shields.io/badge/Three.js-3D_WebGL-E07A16?style=flat-square&logo=three.js)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-0F8A4D?style=flat-square&logo=tailwindcss)
![Firebase](https://img.shields.io/badge/Firebase-Spark_Free_Tier-FF9933?style=flat-square&logo=firebase)
![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)

---

## Inside the Unified Arcade Window

| Tab | Mode | What You Do |
| :--- | :--- | :--- |
| `🏙️` | **Mera Shehar 3D** | Explore a procedurally generated animated 3D city that visibly clears smog, trash piles, and murky water across **50 levels**. Click glowing beacons to launch games! |
| `🏎️` | **Galli Race 3D** | Three.js 3D street-chaos race (`Day/Night`, metro train, glowing desi shops). Dodge **VIP cows** (`H` horn), grab **Garam Chai** turbo, avoid **Nimbu Mirchi** & **Pichkari Splat** traps, and throw **₹500 E-Challans** (`Space`)! |
| `🚦` | **Batti Tod Mat** | Stop before the zebra line on **RED**, drive on **GREEN**, yield to cows & pedestrians, and click wrong-side scooters & window-litterers to issue challans. |
| `🩴` | **Chappal & Challan** | Aim-and-shoot flying chappals & water cannons against animated litter-bug sprites & the **Plastic King Boss** across **16 city-distinct monuments** (`CHALLAN ₹500!` combos up to `x8`). |
| `🚛` | **Gaadiwala Aaya!** | Steer the rolling Kachra Gaadi (Keys `1/2/3` or touch bins) to catch & sort falling Wet, Dry, and Hazardous bags before they hit the street! |
| `🌊` | **Nala Safai Rush** | Real-time 20-second monsoon surge blitz—rapidly blast all 4 storm drains past the `40%` dashed clear line before peak rain hits! |
| `🎤` | **Swachh Tamasha** | Rapid-fire 30-second **Swachh Survekshan** Nukkad Show with 3 realistic Hinglish options & live host punchlines! |

---

## Key Features

- **Register With Any Indian City:** Search from the built-in catalog or **OpenStreetMap Nominatim** (policy-compliant submit-only + caching) right inside **Register**. Your city's 3D hub, 6 games, map pin, and leaderboard entry are created automatically!
- **Strict One-City Membership Lock:** You can **view** any other city's stats, map, and 3D hub, **but can only play & rank for your own registered Home City** (enforced in UI, engine, leaderboard sync, and `firestore.rules`).
- **50 Hard Levels, Auto Hurdles & Daily Swachh Streak:** Tuned exponential XP curve (`L1→L2: 85 XP` up to `L49→L50: 2,158 XP`) with automatic hurdles (*Monsoon Surge*, *Festival Eve Litter*, *Midnight Illegal Dumper*, *Rush-Hour Chaos*) highlighted right inside the arcade tabs. Clearing a red hurdle grants **`+75 Bounty XP` + `100 Citizen Pts`**, and finishing the **3-Goal Daily Checklist** awards **`+150 Bonus XP`**!
- **Unified `Pause (P)` & In-Game `How to Play` Help:** Pause cleanly mid-round in all 5 real-time games (`Resume`, `Restart`, or jump back to `Mera Shehar 3D`), plus tailored controls & tips inside the Arcade Window.
- **Desi Web Audio & Client-Only Meme Soundboard (`🎛️`):** Zero-dependency Web Audio *Gaadiwala* chime, Indian double-honk, VIP cow *"MOOO!"*, Garam Chai turbo whistle, rubber-stamp thuds, and celebratory *dhol* beats—plus a **Soundboard Mixer** with **Master Volume** and browser-only IndexedDB custom `.mp3/.wav/.ogg/.m4a` meme clip overrides!
- **Dual Leaderboards & City Rivalry:**
  - **`🏙️ City Rankings`** — combines Cleanliness (`L1–L50`) + total Citizen Points (`Cleanliness% × 10 + Citizen Pts`) with a live **City-vs-City Rivalry** strip.
  - **`👤 Top Citizens`** — individual **`@user_id`** rankings with per-game filter chips!
- **Security-First Auth:** Official **Firebase Auth** (salted scrypt) when `.env.local` keys are set, atomic batch username/profile creation, hardened per-city/per-user `firestore.rules`, plus browser **Web Crypto PBKDF2-SHA256 (`120,000` rounds) + random 16-byte salt + constant-time compare + 5-try/30s lockout** in local preview mode.
- **Optimized Bundle & Automated CI:** GPU-instanced Three.js corridor (`kaleshWorldBuilder.js`), code-split vendor chunks (`three`, `firebase`, `leaflet`) + `React.lazy()` modals & games, zero-dependency `node --test` suite, and GitHub Actions CI.

---

## Tech Stack (100% Free-Tier)

| Layer | Technology |
| :--- | :--- |
| Frontend | React 19 + Plain JavaScript + Vite 8 + Tailwind CSS v4 |
| 3D & Arcade | Three.js (WebGL) + HTML5 2D Canvas + Web Audio API |
| Maps & Search | Leaflet + React-Leaflet + OpenStreetMap (tiles & Nominatim) |
| Auth & Rankings | Firebase Spark Plan (Auth + Firestore batched writes + single-doc boards) with local fallback |

---

## Quick Start

```bash
git clone https://github.com/HypothesisLabsAI/swachh-bharat-quest.git
cd swachh-bharat-quest
npm install
npm run dev
```

Open `http://localhost:5173`. Everything runs right away in **Local Preview** mode (zero setup needed!).

### Scripts
```bash
npm run dev              # Start local dev server
npm run test             # Run automated unit & city schema tests (node --test)
npm run build            # Build optimized production bundle into dist/
npm run preview          # Preview dist/ locally
npm run validate:cities  # Validate all src/data/cities/*.json files before PRs
```

---

## Player FAQ & Troubleshooting

- **Why are the 6 game tabs locked (`🔒`) when I click another city?**
  That's the intentional **One-City Membership Lock**. You can inspect any Indian city's map stats and **Mera Shehar 3D** hub, but can only play & earn points for your own registered Home City. Click **`Back to {Home City} →`** to play again.
- **Why does the leaderboard show `⚠️ Browser-Only Local Preview` instead of `Live · Firebase`?**
  When `.env.local` (or Vercel Env Vars) has no Firebase keys, the app runs safely offline in `localStorage` preview mode. Add your free Spark Plan keys in `.env.local` and restart Vite to enable live India-wide rankings.
- **My hometown didn't show up immediately while typing in Register → Search. Why?**
  Type at least 2 letters and press **Search** (explicit submit only — no instant autocomplete, respecting OpenStreetMap Nominatim's `1 req/sec` policy). If Nominatim is busy, wait 1–2 seconds and press Search again.
- **Why am I locked out of Login for 30 seconds?**
  After **5 wrong password attempts**, login locks for `30s` to stop brute-force guessing. Wait for the cooldown timer and sign in with your lowercase `user_id` (without `@`).
- **Why can't I hear sound effects?**
  Make sure the top-bar button says **`🔊 Sound`** (not `🔇 Muted`), and click/tap once inside the page so your browser unlocks Web Audio playback.
- **Why do `Mera Shehar 3D` or `Galli Race 3D` show a fallback message?**
  Both 3D views require **WebGL**. Enable hardware acceleration in Chrome/Edge/Firefox or play the 5 fast HTML5 Canvas & arcade modes anytime.

---

## Optional: Enable Live Firebase Cloud Sync

1. Create a free project at [Firebase Console](https://console.firebase.google.com/).
2. Enable **Authentication → Sign-in method → Email/Password** (used behind the scenes for `@user_id` + password logins) and **Anonymous** (for guest reads if needed).
3. Create a **Firestore Database** and paste the rules from [`firestore.rules`](./firestore.rules) into **Firestore → Rules**.
4. Copy `.env.example` to `.env.local` and paste your Web App config values:
   ```bash
   cp .env.example .env.local
   ```
   *(PowerShell: `Copy-Item .env.example .env.local`)*
5. Restart Vite (`npm run dev -- --force`).

> **Note:** `.env.local` is gitignored so your config stays private.

---

## Project Structure

```text
swachh-bharat-quest/
├── .env.example                        # Firebase Spark Plan env template
├── .github/workflows/ci.yml            # GitHub Actions CI (test + validate + build)
├── firestore.rules                     # Hardened rules (immutable cityId & usernames)
├── vercel.json                         # Free Vercel deployment config
├── CONTRIBUTING.md                     # How to add starter cities & PRs
├── tests/                              # Zero-dep node --test unit & schema suites
├── src/
│   ├── components/
│   │   ├── CityHub3D.jsx               # Mera Shehar 3D (Three.js miniature city)
│   │   ├── SwachhKaleshGame.jsx        # Galli Race 3D (Three.js street racer)
│   │   ├── TrafficPatrolGame.jsx       # Batti Tod Mat (Canvas red-light game)
│   │   ├── LandmarkDefenseGame.jsx     # Chappal & Challan (Animated sprites + boss)
│   │   ├── KachraGaadiQuest.jsx        # Gaadiwala Aaya! (Timed waste sorting)
│   │   ├── NalaBlitzQuest.jsx          # Nala Safai Rush (Real-time drain blitz)
│   │   ├── DilemmaCard.jsx             # Swachh Tamasha (Timed civic quiz)
│   │   ├── SoundboardModal.jsx         # Master Volume + IndexedDB meme SFX mixer
│   │   ├── GameInstructions.jsx        # How to Play help panel for all 7 modes
│   │   ├── GameHudBar.jsx              # Sticky top HUD, streak badge & Auth trigger
│   │   ├── GameVfxOverlay.jsx          # Confetti, floating popups & banners
│   │   ├── AuthModal.jsx               # Login/Register + embedded city search
│   │   ├── IndiaMap.jsx                # Leaflet map with 5-tier markers
│   │   ├── CityStatsPanel.jsx          # 50-level XP bar, daily goals & high scores
│   │   └── LeaderboardPanel.jsx        # Dual Rankings + City Rivalry strip
│   ├── data/cities/
│   │   ├── index.js                    # Auto-loads *.json via import.meta.glob
│   │   └── *.json                      # 16 starter cities (budget-free schema)
│   ├── engine/
│   │   ├── cleanlinessEngine.js        # Pure JS scorers for all 6 games
│   │   ├── dailyChallenge.js           # Date-seeded dailies, deep links & Weekly Cup
│   │   └── progressionEngine.js        # 50-level XP curve, zones, hurdles & streaks
│   ├── game/
│   │   ├── landmarkMonuments.js        # 16 procedural city monument silhouettes
│   │   ├── swachhKaleshConfig.js       # 16 city palettes, weather moods & disposal helper
│   │   ├── kaleshWorldBuilder.js       # Instanced 3D street props, rain & ghost racer
│   │   └── kaleshMinimap.js            # 2D circular GPS radar minimap renderer
│   ├── utils/
│   │   └── scorecardCanvas.js          # Lazy 1080×1350 PNG Scorecard generator
│   └── services/
│       ├── authService.js              # Firebase Auth / PBKDF2-SHA256 + lockout
│       ├── citySearchService.js        # Offline catalog + cached OSM Nominatim
│       ├── firebase.js                 # Spark Plan Firebase initializer
│       ├── leaderboardService.js       # Single-doc City & User boards + chunking
│       └── soundEngine.js              # Web Audio desi SFX + custom IndexedDB clips
```

---

## Contributing

Want to add your hometown as a built-in starter city (alongside 16 cities including Mumbai, Delhi, Bengaluru, Chennai, Hyderabad, Indore, Jaipur, Surat, Bhopal, Ahmedabad, Chandigarh, Lucknow, Kochi, Kolkata, Pune, and Varanasi) or build a new feature? Check out **[`CONTRIBUTING.md`](./CONTRIBUTING.md)**!

---

## Deploy for Free

1. Push your fork/branch to GitHub.
2. Open [vercel.com/new](https://vercel.com/new) and import `swachh-bharat-quest` (auto-configured via [`vercel.json`](./vercel.json)).
3. *(Optional)* Add your `VITE_FIREBASE_*` keys in **Project Settings → Environment Variables** for live multi-user cloud auth & leaderboards.
4. Click **Deploy**!

---

## License

MIT © [HypothesisLabsAI](https://github.com/HypothesisLabsAI/swachh-bharat-quest) · Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
