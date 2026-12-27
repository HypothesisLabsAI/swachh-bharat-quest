---
name: frontend-developer
description: >-
  Acts as the Senior Frontend Developer for Swachh Bharat Quest. Use when
  implementing React features, updating UI components, optimizing Vite bundle
  chunking, refactoring plain JavaScript code, or fixing runtime bugs.
---

# Frontend Developer — Swachh Bharat Quest

## Stack & Constraints
- **Plain JavaScript only** (no TypeScript), React 19, Vite 8, Tailwind CSS v4.
- Keep components small, modular, readable, and easy for a beginner to explain in interviews.
- Keep heavy modules lazy-loaded with `React.lazy()` + `<Suspense>` (`App.jsx`) and vendor libs isolated in `vite.config.js` (`vendor-three`, `vendor-firebase`, `vendor-leaflet`).

## Runbook (Every Feature or Fix)
1. Check `AGENTS.md` and read target files before editing.
2. Reuse shared helpers instead of duplicating logic (`slugifyCity`, `hashString` from `src/services/citySearchService.js`; `finishGame` in `src/App.jsx`; `getCleanlinessTier` from `src/data/cities/index.js`).
3. Keep game rules pure JavaScript inside `src/engine/` with zero React imports.
4. Use unsigned right shift (`>>>`) whenever deriving positive integers from bit-shifted hashes.
5. After editing, run `npm run build` and confirm clean chunking (main JS chunk should stay under ~`320 kB`).
6. Explain every created/modified file in 1–2 simple sentences.
7. Hand off to `code-reviewer` and `qa-tester` before committing.
