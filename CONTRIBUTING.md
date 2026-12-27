# Contributing to Swachh Bharat Quest

Thank you for helping build **Swachh Bharat Quest**! Anyone can add a new starter Indian city via Pull Request by creating **one clean JSON file** — zero JavaScript edits needed!

`src/data/cities/index.js` automatically discovers every `*.json` file in `src/data/cities/` using Vite's `import.meta.glob`.

---

## How to Add a Starter City (Step-by-Step)

### 1. Fork, Clone & Branch
```bash
git clone https://github.com/<your-username>/swachh-bharat-quest.git
cd swachh-bharat-quest
npm install
git checkout -b feat/city-lucknow
```

### 2. Create `src/data/cities/<city>.json`
Use this exact **budget-free** starter city schema (lowercase filename matching `id`):

```json
{
  "id": "lucknow",
  "name": "Lucknow",
  "state": "Uttar Pradesh",
  "nickname": "City of Nawabs",
  "coordinates": [26.8467, 80.9462],
  "stats": {
    "population": 3800000,
    "cleanlinessScore": 58,
    "wasteSegregationRate": 48,
    "waterConservationScore": 44,
    "publicParticipation": 60
  },
  "landmark": {
    "id": "gomti-riverfront",
    "name": "Gomti Riverfront Park",
    "description": "Defend and keep Lucknow's signature riverfront spotless across all 50 levels."
  }
}
```

### Field Reference
- `id`: Unique lowercase slug matching the filename (`lucknow`).
- `name`: Display name of the city.
- `state`: Indian state or union territory.
- `nickname`: Short tagline shown in the stats panel.
- `coordinates`: `[latitude, longitude]` decimal pair inside India.
- `stats`:
  - `population`: Integer city population.
  - `cleanlinessScore`, `wasteSegregationRate`, `waterConservationScore`, `publicParticipation` — integers from `0` to `100`.
- `landmark`:
  - `id`: Unique slug for the landmark.
  - `name`: Iconic monument/place defended in **Chappal & Challan**.
  - `description`: Short 1-line description.

*(No `budgetLakhs`, `costLakhs`, or `dilemmas` fields are needed — all 6 games are free to play with zero budgets!)*

### 3. Test Locally
```bash
npm run validate:cities
npm run dev
```
Check on `http://localhost:5173`:
1. `npm run validate:cities` prints `[PASS]` for your new city JSON (zero schema/coordinate errors).
2. Your new city marker appears at the right location on the **India Map**.
3. Clicking it loads its unique **Mera Shehar 3D** hub, **Galli Race 3D** theme, and landmark inside **Chappal & Challan**.
4. It appears inside **Register → Home City Search** and **City Rankings**.

Verify the production build passes:
```bash
npm run build
```

### 4. Commit, Push & Open a Pull Request
```bash
git add src/data/cities/<your-city>.json
git commit -m "feat(city): add <City Name> starter data"
git push -u origin feat/city-<your-city>
```

---

## Pull Request Checklist
- [ ] File is placed in `src/data/cities/<city>.json` (valid JSON, no trailing commas).
- [ ] `npm run validate:cities` passes with `0` errors.
- [ ] Uses the clean budget-free schema (no `budgetLakhs`/`costLakhs`/`dilemmas`).
- [ ] All score fields are integers between `0` and `100`.
- [ ] Coordinates are `[latitude, longitude]` (not swapped).
- [ ] No secrets or `.env.local` files are committed.
- [ ] No paid APIs or copyrighted audio/images are added.
- [ ] `npm run build` passes cleanly.

---

## Great Beginner-Friendly PR Ideas
- Add custom city palettes/road names in `src/game/swachhKaleshConfig.js`.
- Add more real **Swachh Survekshan** scenarios to **Swachh Tamasha** (`src/components/DilemmaCard.jsx`).
- Add more household waste items to **Gaadiwala Aaya!** (`src/engine/cleanlinessEngine.js`).
- Add a **Custom Indian Meme Soundboard Mixer** (local browser `.mp3/.wav` uploads).
- Add Vitest unit tests for `src/engine/cleanlinessEngine.js` and `src/engine/progressionEngine.js`.
