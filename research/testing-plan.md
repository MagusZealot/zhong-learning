# Test plan — data layer & SRS logic

## Runner

- **Jest** (already configured: `npm test` = `jest`; `@types/jest` present). Node environment — no device, no Expo runtime, no STT/audio needed. CI-friendly.

## Data layer (expo-sqlite queries + seed DB)

- Target: `scripts/seed-db.js` field mapping and schema generation.
- Approach: unit tests with `sql.js` in-memory database (`new SQL.Database()`), run in Node.
- Coverage:
  - Schema creation: `vocabulary` and `user_progress` tables, composite PK `(vocab_id, skill_type)`, index `idx_vocabulary_hsk3_level`, CHECK constraint on skill_type.
  - Field map transforms: `definitions` wrapped as JSON array `[en]`; `hsk3_level` "7-9" → 7; nulls for missing example/hsk2_level; `pos_en` as JSON array.
  - Row count matches input (11,000 words); every row has non-null required fields.
  - Re-seed idempotency: running twice produces identical row counts.
- Location: `tests/data/seed-db.test.js`.

## SRS logic (SM-2 grade mapping + due queue)

- Target: pure SM-2 functions (to be extracted into `src/srs.ts` at implementation; tests written against that module's interface).
- Coverage:
  - Again/Hard/Good/Easy → new status, repetitions, interval_days, ease_factor (EF clamped [1.3, 3.0]) per docs/SRS_RULES.md.
  - Edge cases: first review of a 'new' card (reps==0 → Again 1 day, Good 6 days, Easy 4 days); mastered at interval ≥ 30 days; Again lapses to 'reviewing'.
  - Due determination: card due when `Date.now() >= next_review_at`.
- Location: `tests/srs/srs.test.ts` (TypeScript, matches `src/` code).

## Due-queue aggregation

- Coverage: `next_review_at <= now` filter, `ORDER BY next_review_at ASC`, LIMIT/OFFSET pagination, per-skill `skill_type` filter, COUNT(*) due total, grouped by `hsk3_level` for per-band badge. Built on the same in-memory sql.js fixture approach as data-layer tests.
- Location: `tests/data/due-queue.test.js`.

## Strategy

- All tests run via `npm test`; no network, no device, no Expo Go. Tests exercise logic and SQL shape, not UI. If a test needs SQLite features sql.js lacks, mock at the query-string level rather than the device API.
