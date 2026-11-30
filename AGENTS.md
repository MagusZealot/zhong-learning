## Agent skills

### Issue tracker

Issues live in GitHub Issues for this repo via `gh`. See `docs/agents/issue-tracker.md`.
Specs and their tickets are GitHub issues too: read any with `gh issue view <n>` (spec #23, tickets #24–#30; map #1).

### Coding standards

Judgement calls reviewers enforce are in `CODING_STANDARDS.md`. Lint/typecheck/test are enforced by pre-commit and CI.

### Triage labels

Five canonical triage labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Schema: `docs/DATABASE.md`. SRS rules: `docs/SRS_RULES.md`.

### Wayfinding

Map issue #1 is `wayfinder:map` and holds all settled decisions for the app; its closed child tickets (#2–#22) are the per-domain specs. Per-mode specs live in `research/` (hsk3-dataset-choice, makemeahanzi-dataset, expo-speech-reading-audio, expo-speech-recognition-stt, reading-spec, writing-spec, navigation-spec, testing-plan). See `docs/agents/issue-tracker.md#wayfinding-operations`.

The map body is stored on GitHub issue #1 only — there is no local copy. Read it with `gh issue view 1 --json body` and rewrite it with `gh issue edit 1 --body-file <path>`; do not edit a local map file (none exists). Claim tickets with `gh issue edit <n> --add-assignee '@me'`; close with `gh issue comment <n> --body-file <path>` then `gh issue close <n>`.
