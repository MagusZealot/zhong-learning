# zhong-learning — HSK 3.0 flashcard web app

> The canonical app lives in `zhong-learning/`; run all npm commands there.

## Repo layout

- `zhong-learning/` — Vite + React + TypeScript app (its own `package.json`, `src/`, `tests/`, `AGENTS.md`). Tracked even though root `.gitignore` lists `/zhong-learning/`; use `git add -f` for new files under it. All `npm` commands run with `working-directory: zhong-learning/` (see `.github/workflows/ci.yml`).
- `.github/workflows/` — CI and deploy workflows
- `docs/` — domain docs (`data.md`, `srs.md` in `zhong-learning/docs/`)

## Issue tracker

Issues live in GitHub Issues via `gh`. Read any with `gh issue view <n>`.

## Triage labels

Five canonical labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.

## Wayfinding

The open `wayfinder:map` issue holds settled decisions. Find it with `gh issue list --label wayfinder:map --state open`. Child tickets use native GitHub issue dependencies (`--blocked-by`, `--parent`) and labels `wayfinder:map` / `wayfinder:<type>`.

## Commands (run in `zhong-learning/`)

- `npm run dev` — start Vite dev server
- `npm run build` — typecheck + production build to `dist/`
- `npm run typecheck` — `tsc --noEmit`
- `npm run lint` — ESLint against `src/`
- `npm test` — Vitest run

## Coding standards

Judgement calls reviewers enforce are in `CODING_STANDARDS.md` (root). Lint/typecheck/test enforced by pre-commit and CI.
