# Swachh Bharat Quest

An open-source Indian civic-strategy web game where players clean real Indian cities across **5 Cleanliness Levels**—balancing municipal budgets, civic sense, waste segregation, heritage landmarks, and morning collection rounds.

![Stack](https://img.shields.io/badge/React-19-046A38?style=flat-square&logo=react)
![Vite](https://img.shields.io/badge/Vite-8-E07A16?style=flat-square&logo=vite)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-0F8A4D?style=flat-square&logo=tailwindcss)
![Firebase](https://img.shields.io/badge/Firebase-Spark_Free_Tier-FF9933?style=flat-square&logo=firebase)
![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)

---

## Features

- **Interactive India Map (`react-leaflet` + OpenStreetMap):** Color-coded city markers across 5 Cleanliness Levels (`L1 Crisis Zone` → `L5 Swachh Champion`) with hover tooltips and a live legend—no paid Maps API needed.
- **Modular Open-Source Cities:** Starter cities (**Indore**, **Jaipur**, **Pune**, **Varanasi**) auto-load from `src/data/cities/*.json`. Contributors can add a new city in a single JSON file!
- **Ward Panchayat Dilemmas:** Real-world civic trade-offs (single-use plastic, informal waste workers, pilgrimage waste on ghats, apartment wet-waste composting) that update Cleanliness, Waste Segregation, Water Conservation, Civic Sense, and Budget live.
- **Swachhata Landmark Restoration:** Unlock and restore each city's iconic landmark through a 3-stage inline SVG transformation (*Needs Cleanup First* → *Ready to Restore* → *Restored Pride*).
- **7 AM Kachra Gaadi Quest:** Choose a morning dispatch van (*Standard Bell Van* or *EV Twin-Bin Tipper*) and sort household waste into **Wet**, **Dry**, and **Hazardous** bins before the 20-second bell runs out.
- **Free-Tier National Leaderboard:** Single-document Firestore leaderboard (`leaderboards/national`, 1 read!) with anonymous auth and atomic **batched mission writes** (`writeBatch`), plus an automatic `localStorage` preview mode when Firebase keys aren't configured.

---

## Tech Stack (100% Free-Tier)

| Layer | Technology | Why It Was Chosen |
| :--- | :--- | :--- |
| Frontend | React 19 + Plain JavaScript | Beginner-friendly, readable, no TypeScript overhead |
| Build Tool | Vite | Fast dev server, HMR, and automatic JSON discovery via `import.meta.glob` |
| Styling | Tailwind CSS v4 | Warm custom palette (`saffron`, `emerald-india`, `cream`) with zero config files |
| Maps | Leaflet + React-Leaflet + OpenStreetMap | Completely free tiles with zero API keys |
| Backend (Optional) | Firebase Spark Plan (Auth + Firestore) | Anonymous auth, 1-doc leaderboard read, and batched writes minimize quota |

---

## Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/HypothesisLabsAI/swachh-bharat-quest.git
cd swachh-bharat-quest

# 2. Install dependencies
npm install

# 3. Start the local dev server
npm run dev
```

Open `http://localhost:5173` in your browser. Everything works right away—the leaderboard automatically runs in **Preview · Local Mode** using `localStorage`.

### Other Scripts

```bash
npm run build     # Build production bundle into dist/
npm run preview   # Preview the production build locally
```

---

## Optional: Enable Live Firebase Leaderboard

To switch from **Preview · Local Mode** to **Live · Firebase** on the free Spark Plan:

1. Create a free project at [Firebase Console](https://console.firebase.google.com/).
2. Enable **Authentication → Sign-in method → Anonymous**.
3. Create a **Firestore Database** in production or test mode, then paste the rules from [`firestore.rules`](./firestore.rules) into **Firestore → Rules**.
4. In **Project Settings → Your apps**, register a Web App and copy its config values.
5. Copy `.env.example` to `.env.local` and fill in your values:
   ```bash
   cp .env.example .env.local
   ```
   *(On Windows PowerShell: `Copy-Item .env.example .env.local`)*
6. Restart the dev server (`npm run dev -- --force`). The badge on the leaderboard will switch to **Live · Firebase**!

> **Note:** `.env.local` is gitignored so your config stays private and out of commits.

---

## Project Structure

```text
swachh-bharat-quest/
├── .env.example                        # Template for Firebase Spark Plan env vars
├── firestore.rules                     # Starter Firestore security rules
├── vercel.json                         # Free deployment config for Vercel
├── CONTRIBUTING.md                     # Step-by-step guide to add a new city via PR
├── src/
│   ├── components/
│   │   ├── IndiaMap.jsx                # react-leaflet map + 5-level legend
│   │   ├── CityStatsPanel.jsx          # L1–L5 stepper, stats bars, budget & progress
│   │   ├── DilemmaCard.jsx             # Playable Ward Panchayat decision card
│   │   ├── LandmarkRestoration.jsx     # 3-stage SVG landmark restoration quest
│   │   ├── KachraGaadiQuest.jsx        # Timed 7 AM waste-sorting mini-quest
│   │   └── LeaderboardPanel.jsx        # Single-doc leaderboard + batch sync
│   ├── data/cities/
│   │   ├── index.js                    # Auto-loads *.json files + 5-level helpers
│   │   ├── indore.json
│   │   ├── jaipur.json
│   │   ├── pune.json
│   │   └── varanasi.json
│   ├── engine/
│   │   └── cleanlinessEngine.js        # Pure JS game rules (no React)
│   └── services/
│       ├── firebase.js                 # Spark Plan setup + anonymous auth
│       └── leaderboardService.js       # Batched writes + localStorage fallback
```

---

## Contributing — Add Your City!

Want to add your hometown (Bengaluru, Chennai, Kolkata, Kochi, Lucknow, Surat…)? You only need to create **one JSON file** in `src/data/cities/`—no JavaScript edits required!

See **[`CONTRIBUTING.md`](./CONTRIBUTING.md)** for the full template and Pull Request checklist.

---

## Deploy for Free

### Option A: Vercel (Recommended — 2 Minutes)
1. Push your repo to GitHub.
2. Go to [vercel.com/new](https://vercel.com/new) and import `swachh-bharat-quest`.
3. Vercel automatically detects Vite (and reads [`vercel.json`](./vercel.json)).
4. *(Optional)* Add your `VITE_FIREBASE_*` keys under **Project Settings → Environment Variables** for live Firebase mode.
5. Click **Deploy** — you'll get a free `https://...vercel.app` URL with automatic deploys on every push to `main`!

### Option B: Firebase Hosting
1. Run `npm install -g firebase-tools` and `firebase login`.
2. Run `firebase init hosting` (set public directory to `dist`, single-page app: `Yes`).
3. Run `npm run build` and `firebase deploy`.

---

## License

MIT © [HypothesisLabsAI](https://github.com/HypothesisLabsAI/swachh-bharat-quest) · Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
