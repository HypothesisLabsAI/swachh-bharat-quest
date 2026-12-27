# Contributing to Swachh Bharat Quest

Thank you for helping build **Swachh Bharat Quest**! This project is designed to be beginner-friendly and open-source—anyone can add a new Indian city via a Pull Request by creating **one JSON file**.

No JavaScript changes are needed because `src/data/cities/index.js` automatically discovers every `*.json` file in `src/data/cities/` using Vite's `import.meta.glob`.

---

## How to Add Your City (Step-by-Step)

### 1. Fork & Clone
```bash
git clone https://github.com/<your-username>/swachh-bharat-quest.git
cd swachh-bharat-quest
npm install
```

### 2. Create a Feature Branch
```bash
git checkout -b feat/city-bengaluru
```

### 3. Add Your City JSON File
Create a lowercase file inside `src/data/cities/`, for example: `src/data/cities/bengaluru.json`.

Copy and customize this template:

```json
{
  "id": "bengaluru",
  "name": "Bengaluru",
  "state": "Karnataka",
  "nickname": "The Garden City",
  "coordinates": [12.9716, 77.5946],
  "stats": {
    "population": 13600000,
    "cleanlinessScore": 62,
    "wasteSegregationRate": 55,
    "waterConservationScore": 44,
    "publicParticipation": 68,
    "budgetLakhs": 620
  },
  "landmark": {
    "id": "lalbagh-lakefront",
    "name": "Lalbagh Botanical Lakefront",
    "description": "Restore lake walking paths with rainwater recharge pits, leaf-composting bays, and zero-plastic visitor zones.",
    "costLakhs": 95,
    "minCleanliness": 65,
    "effects": {
      "cleanlinessScore": 9,
      "waterConservationScore": 12,
      "publicParticipation": 8
    }
  },
  "dilemmas": [
    {
      "id": "bengaluru-black-spot-dumping",
      "title": "Street-Corner Garbage Black Spots",
      "category": "Waste Management",
      "description": "Late-night dumping keeps turning residential corners into open waste spots. How should the ward respond?",
      "choices": [
        {
          "id": "ward-beautification-volunteers",
          "label": "Clear spots with resident volunteers and add evening pickup carts",
          "costLakhs": 60,
          "effects": {
            "cleanlinessScore": 9,
            "wasteSegregationRate": 7,
            "publicParticipation": 11
          },
          "outcome": "Clean painted corners and flexible evening carts win over commuters and sharply cut overnight dumping."
        },
        {
          "id": "cctv-fines-only",
          "label": "Install cameras and issue strict fines without extra collection slots",
          "costLakhs": 30,
          "effects": {
            "cleanlinessScore": 5,
            "wasteSegregationRate": 2,
            "publicParticipation": -6
          },
          "outcome": "Dumping drops on monitored streets, though residents complain about missed pickup windows."
        }
      ]
    }
  ]
}
```

### Field Reference
- `id`: Unique lowercase slug matching your filename (`bengaluru`).
- `coordinates`: `[latitude, longitude]` decimal pair inside India.
- `stats`:
  - `cleanlinessScore`, `wasteSegregationRate`, `waterConservationScore`, `publicParticipation` — integers from `0` to `100`.
  - `budgetLakhs` — starting municipal budget in ₹ Lakhs (e.g., `500`).
  - `population` — total city population as an integer.
- `landmark` *(recommended)*:
  - `costLakhs`: Budget required to restore the landmark.
  - `minCleanliness`: Minimum cleanliness score (`0–100`) needed to unlock restoration.
  - `effects`: Stat boosts granted when restored.
- `dilemmas`: At least 1 dilemma object with 2 `choices`. Each choice includes `costLakhs`, `effects`, and a short `outcome` sentence.

### 4. Test Locally
```bash
npm run dev
```
Check on `http://localhost:5173`:
1. Your new city marker appears in the right location on the India map.
2. Clicking it loads your city's stats, Ward Dilemma, Landmark, and 7 AM Kachra Gaadi tab cleanly.
3. The city also appears on the National City Leaderboard.

Then verify the production build passes:
```bash
npm run build
```

### 5. Commit, Push & Open a Pull Request
```bash
git add src/data/cities/<your-city>.json
git commit -m "feat(city): add <City Name> starter data"
git push -u origin feat/city-<your-city>
```
Open a Pull Request on GitHub describing your city and its local civic dilemma!

---

## Pull Request Checklist
- [ ] File is placed in `src/data/cities/<city>.json` (valid JSON, no trailing commas).
- [ ] All score fields are between `0` and `100`.
- [ ] Coordinates are `[latitude, longitude]` (not swapped).
- [ ] No secrets or `.env.local` files are committed.
- [ ] No paid APIs or external images are introduced.
- [ ] `npm run build` succeeds with zero errors.

---

## Ideas for Other Beginner-Friendly PRs
- Add a **Pre-Monsoon Nala Blitz** tactical quest alongside **7 AM Kachra Gaadi**.
- Add a second Ward Panchayat dilemma to existing cities (`jaipur.json`, `indore.json`, `varanasi.json`, `pune.json`).
- Add unit tests for `src/engine/cleanlinessEngine.js`.
- Improve mobile polish or keyboard accessibility on the quest tabs.
