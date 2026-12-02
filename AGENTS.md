## Agent skills

### Issue tracker

Issues live in GitHub Issues for this repo via `gh`. See `docs/agents/issue-tracker.md`.
Specs and their tickets are GitHub issues too: read any with `gh issue view <n>` (spec #23, tickets #24–#30).

### Coding standards

Judgement calls reviewers enforce are in `CODING_STANDARDS.md`. Lint/typecheck/test are enforced by pre-commit and CI.

### Triage labels

Five canonical triage labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Schema: `docs/DATABASE.md`. SRS rules: `docs/SRS_RULES.md`.

### Wayfinding

The map is the open `wayfinder:map` issue; find it with `gh issue list --label wayfinder:map --state open`. It holds all settled decisions for the app; its closed child tickets are the per-domain specs. Per-mode specs live in `research/` (hsk3-dataset-choice, makemeahanzi-dataset, expo-speech-reading-audio, expo-speech-recognition-stt, reading-spec, writing-spec, navigation-spec, testing-plan). See `docs/agents/issue-tracker.md#wayfinding-operations`.

The map body is stored on GitHub only — there is no local copy. Read it with `gh issue view <n> --json body` (where `<n>` is the open map issue) and rewrite it with `gh issue edit <n> --body-file <path>`; do not edit a local map file. Claim tickets with `gh issue edit <n> --add-assignee '@me'`; close with `gh issue comment <n> --body-file <path>` then `gh issue close <n>`.

Wayfinder research findings live in `research/` (e.g. `writing-medians.md`, `expo-go-reliability.md`).

### Source tree

- `src/` — app shell (`app.tsx`), screens (Dashboard, WordList, Reading, Writing, Talking), db layer (`sql`, `loadAssetDb`, `writeSrs`, `dueQueue`, `bandUnlock`), hooks (`useProgress`, `useBandUnlock`, `useSessionLimits`), SRS (`srs.ts`), writing/compare logic (`writing/deviation.ts`, `compare/talking.ts`), types.
- `scripts/` — `seed-db.js` (pre-builds `assets/db/hsk.db`), `inject-require-shim.js` (post-build shim for `dist/index.html`), `dev-web.js` (runs `expo export` then serves `dist/`).
- `metro.config.js` — Metro bundler config for `expo export`/web; set `transformer.enableBabelRCLookup` to make Metro read `babel.config.js`.
- `babel.config.js` — Babel preset options for `babel-preset-expo`; only read by Metro when `enableBabelRCLookup` is true.
- `tsconfig.json` — extends `expo/tsconfig.base`; `moduleResolution: bundler`.
- `dist/` — gitignored static web export output (`npm run export`).
- `research/` — per-mode specs and wayfinder research findings.
- `tests/` — data/db/session/writing test suites (Jest).
