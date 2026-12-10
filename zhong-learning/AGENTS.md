# zhong-learning — Vite + React + TypeScript flashcard app

## Stack

Vite + React + TypeScript, static build to `dist/`, base `/zhong-learning/`, deployed to GitHub Pages. Not Expo/React Native.

## Source tree

- `src/` — App shell (`App.tsx`), screens (`Reading.tsx`, `Writing.tsx`, `Talking.tsx`), SRS (`srs.ts`), types (`types.ts`), entry (`main.tsx`)
- `tests/` — colocated test files (`.test.ts` / `.test.tsx`) run with Vitest
- `docs/` — `data.md`, `srs.md`
- `public/data/hsk.json` — static HSK vocabulary dataset
- `scripts/` — `seed-db.js`, `inject-require-shim.js`, `dev-web.js`

## Commands

- `npm run dev` — start Vite dev server
- `npm run build` — typecheck + production build to `dist/`
- `npm run preview` — preview the production build
- `npm run typecheck` — `tsc --noEmit`
- `npm run lint` — ESLint against `src/`
- `npm test` — Vitest run

## Data

- Vocabulary: static `public/data/hsk.json` (HSK levels 1–6 individually, level 7 = Bands 7–9)
- Progress: `localStorage` JSON dictionary keyed by `zhong_progress|${wordId}|${skillType}` (`reading` | `writing` | `speaking`), SM-2 fields
- Skill modes: Reading (MVP), Writing (`hanzi-writer`), Talking (Web Speech API with text fallback)

## Docs rule

Every slice/ticket changing architecture, data schemas, or SRS grading rules updates `README.md` and `docs/` (data.md, srs.md) as an explicit acceptance criterion.
