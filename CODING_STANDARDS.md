# Coding Standards — zhong-learning

Judgement calls reviewers enforce. Mechanical rules (lint via eslint-config-expo + prettier, typecheck via tsc, tests via jest) are enforced by pre-commit and CI and are not repeated here.

## Study-mode screens must not duplicate the SRS write path

Reading, Talking, and Writing each read a `user_progress` row, apply `updateSrs`, and upsert it by `(vocab_id, skill_type)`. Do not reimplement that block per screen. Call `src/db/writeSrs.ts` `recordGrade(db, { vocabId, skillType, grade, now })` instead. If you add a fourth study mode, reuse `recordGrade`, don't copy it.

Rationale: any SRS field change is shotgun surgery across every screen that duplicates it.

## Share SQL test fixtures

Data-layer tests (`tests/data/*`) each need `vocabulary` + `user_progress` schema plus seed helpers. Do not triplicate `createDb` / `insertVocab` / `insertProgress`. Extract a shared fixture module and import it.

Rationale: schema changes become one edit instead of N.

## Canvas rendering must not be duplicated per mode

Writing renders `<DrawingCanvas>` plus an identical `PanGestureHandler` block in two places (animation + drawing). Parameterize into one `renderCanvas` taking stroke data as a prop.

Rationale: one canvas component, not two copies that drift.

## Avoid threading data-clump props across screens

`{ db, word, onBack }` travels together into Reading, Talking, and Writing. Pass a typed object (or keep study-word state in `App`) rather than splatting the same three primitives at three call sites.

Rationale: a clump travelling together signals a type wanting to be born.
