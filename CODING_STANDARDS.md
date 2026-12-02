# Coding Standards — zhong-learning

Judgement calls reviewers enforce. Mechanical rules (lint via eslint-config-expo + prettier, typecheck via tsc, tests via jest) are enforced by pre-commit and CI and are not repeated here.

## Status: pending reauthor for Vite + localStorage stack

The rules below were written for the retired Expo + React Native + SQLite stack (db layer, `writeSrs`, SQL fixtures, `PanGestureHandler`/`DrawingCanvas`, `{ db, word, onBack }` prop clump). That stack is pivoted away in favor of Vite + React, `public/data/hsk.json`, and `localStorage` SM-2 progress, so none of these rules currently apply to any in-repo code.

Reauthor this file for the new stack as Slices 1–3 land. Until then, mechanical checks (lint/typecheck/test) remain the enforceable guardrail; do not enforce the retired rules below against new Vite/web code.
