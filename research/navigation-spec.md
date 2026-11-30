# Navigation spec — level unlock gating between bands

## Unlock rule

- Band 1 is unlocked by default (first time the app opens).
- Band N+1 (N = 1..8) unlocks when band N reaches the mastery threshold: at least `MASTERY_UNLOCK_PCT = 80` (tunable constant) of band N's words have `status == 'mastered'` in the `reading` skill.
- Reading is the anchor skill for gating; writing/speaking mastery is tracked independently but does not gate band unlock.

## Mastery definition

- A word is mastered in a skill when `user_progress.status == 'mastered'` for `(vocab_id, skill_type)`.
- Per docs/SRS_RULES.md status transitions: `'mastered'` is set when `status == 'reviewing'` and `interval_days >= 30`; an Again lapses it back to `'reviewing'`.

## Derivation (no schema change)

- Unlock state is **derived client-side on dashboard load**, not persisted:
  ```
  SELECT COUNT(*) FILTER (WHERE up.status = 'mastered' AND up.skill_type = 'reading')
       * 100.0 / COUNT(*)
  FROM user_progress up JOIN vocabulary v ON v.id = up.vocab_id
  WHERE v.hsk3_level = :band
  ```
  Words with no `user_progress` row count as not mastered (status defaults to 'new').
- Bands above the highest unlocked band are disabled in the band picker; tapping a locked band shows a "Complete band N to unlock" cue.
- No new tables or columns; no change to docs/DATABASE.md. The only docs touchpoint is this spec.

## Acceptance criteria

- [x] Decision recorded (this document)
- [x] Band 1 unlocked by default; bands 2–9 gated on 80% reading mastery of previous band
- [x] Unlock state derived from user_progress on dashboard load, not stored
- [x] No schema change; docs/DATABASE.md unaffected
