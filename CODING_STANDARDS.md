# Coding Standards — zhong-learning

Judgement calls reviewers enforce. Mechanical rules (ESLint, `tsc --noEmit`, `vitest run`) are
enforced by `.github/workflows/ci.yml` and are not repeated here.

Stack: Vite + React + TypeScript, static GitHub Pages at `/zhong-learning/`, no database, no
IndexedDB, no Expo/React Native.

## Lint config

If `eslint-plugin-react` or `eslint-plugin-react-hooks` appear in `devDependencies`,
they must be referenced in `eslint.config.js`. Installed but unwired plugins are
silently skipped by ESLint, so lint passes without checking React code.

## SM-2 grading

The canonical SM-2 grade mapping is specified in `docs/srs-review-summary.md` (adopted via
wayfinder ticket #61) and summarized in `docs/srs.md`. Every mode (Reading, Writing, Talking)
and every SRS test must use this mapping. Do not diverge by mode.

- `src/srs.ts` is the single implementation of `applyGrade` / `initialEntry` / `isDue`.
- Do not re-implement SM-2 math in components.

## Progress schema (localStorage)

Key: `zhong_progress|${wordId}|${skillType}` where `skillType` is `reading` | `writing` |
`speaking`.

Entry shape (see `src/types.ts`): `wordId`, `skillType`, `interval`, `ease`, `nextReview`,
`repetitions`.

- New words start at `interval: 0`, `ease: 2.5`, `repetitions: 0`, due immediately.
- `nextReview = Date.now() + interval * 24 * 60 * 60 * 1000` (Again: now + 60 s).
- Progress import (`Talking.tsx handleImport`) must validate every required field
  (`wordId`, `skillType`, `interval`, `ease`, `nextReview`, `repetitions`) and reject
  non-numeric / out-of-range values (NaN, negative ease, negative interval) before merging.

## Data schema (`public/data/hsk.json`)

Entry shape (see `src/types.ts`): `wordId`, `hanzi`, `pinyin` (tone marks), `english`,
`level` (1–6 individually, 7 = Bands 7–9), `example_sentence`.

- Do not overwrite the full word list with only due cards (Reading mode). Keep the full level
  list intact and filter for due cards as a separate review queue.

## Component mount lifecycle

- `hanzi-writer` `HanziWriter.create()` must be called only after its container DOM node
  mounts (effect keyed on the quiz stage), not during render/`startQuiz`. Destroy/cancel the
  writer on unmount or stage change. Show the canvas only once the writer is ready.
- Talking mode: exactly one card-advance trigger per card (recognition end OR fallback submit OR
  Next card, not all three); verdict shown before advancing; no stale verdicts on the next prompt.

## Tests

- Vitest + React Testing Library + jest-dom, jsdom env, colocated `.test.ts` / `.test.tsx`.
- `npm test` = `vitest run`.
- Mock `hanzi-writer` and `SpeechRecognition`/`webkitSpeechRecognition`; do not render the real
  writer or stub browser APIs via MSW.
- Use `vi.setSystemTime(...)` for deterministic `nextReview`/`isDue` assertions.
- Test files must not rely on implicit global test types (`describe`, `it`, `expect`,
  `beforeEach`). Every test file is covered by `src/test-globals.d.ts` (`/// <reference types="vitest/globals" />`);
  do not add a second type source, and never install `@types/jest` or `@types/mocha` as a substitute.

## Docs rule

Every slice/ticket changing architecture, data schemas, or SRS grading rules updates
`README.md` and `docs/` (`data.md`, `srs.md`) as an explicit acceptance criterion.

## Out of scope

Duolingo-like product features (dashboard, ordered lessons, listening, sentence-building,
traditional-character teaching, accounts/sync, PWA beyond static GitHub Pages) are deferred to a
future spec and must not appear in this stack.
