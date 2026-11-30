# SRS Rules — SM-2 Grade Mapping

## Scope

Defines how each self-grade (Again / Hard / Good / Easy) maps to SM-2 updates for the `user_progress` table (skill_type: reading | writing | speaking).

## Defaults (new card)

| Field              | Default | Notes                               |
| ------------------ | ------- | ----------------------------------- |
| `status`           | `'new'` | Card never reviewed                 |
| `ease_factor`      | `2.5`   | SM-2 ease factor, clamped min `1.3` |
| `interval_days`    | `0`     | Days until next review              |
| `repetitions`      | `0`     | Successful consecutive reviews      |
| `next_review_at`   | `now`   | Due immediately                     |
| `last_reviewed_at` | `null`  | Not yet reviewed                    |

## Grade → SM-2 mapping

| Grade     | Meaning                  | `status`      | `repetitions` | `interval_days`                                       | `ease_factor`         | `next_review_at`                        |
| --------- | ------------------------ | ------------- | ------------- | ----------------------------------------------------- | --------------------- | --------------------------------------- |
| **Again** | Forgot / wrong           | `'learning'`  | `0`           | `1`                                                   | `max(1.3, EF − 0.2)`  | `now + 1 minute` (re-learn immediately) |
| **Hard**  | Recalled with difficulty | `'reviewing'` | `reps + 1`    | `max(1, round(interval × 1.2))`; if `reps == 0` → `1` | unchanged             | `now + interval_days`                   |
| **Good**  | Recalled normally        | `'reviewing'` | `reps + 1`    | `reps == 1` → `6`; else `round(interval × EF)`        | `max(1.3, EF − 0.14)` | `now + interval_days`                   |
| **Easy**  | Recalled easily          | `'reviewing'` | `reps + 1`    | `round(interval × EF × 1.3)`; if `reps == 0` → `4`    | `min(3.0, EF + 0.1)`  | `now + interval_days`                   |

### Notes on intervals

- `now` = `Date.now()` at review time (Unix ms).
- `next_review_at` is stored as Unix ms; a card is **due** when `now >= next_review_at`.
- First review of a `'new'` card: `interval_days` starts at `0`, so Again → 1 day, Good → 6 days (after `reps` becomes 1), Easy → 4 days.

### Status transitions

- `'new'` → `'learning'` on first Again; → `'reviewing'` on first Hard/Good/Easy.
- `'learning'` → `'reviewing'` once the card passes (Hard/Good/Easy) at an interval ≥ 1 day.
- `'mastered'`: set when `status == 'reviewing'` and `interval_days >= 30` (card stable at a month+ interval). A card can lapse back to `'reviewing'` on an Again.

### Ease factor clamp

- `ease_factor` is clamped to `[1.3, 3.0]`. Below 1.3 the card is effectively relearning; above 3.0 intervals grow too fast.

## Due queue, due-count badge & session limits

### Due-queue aggregation

- Query: `SELECT up.*, v.hsk3_level, v.simplified FROM user_progress up JOIN vocabulary v ON v.id = up.vocab_id WHERE up.next_review_at <= :now ORDER BY up.next_review_at ASC LIMIT :limit OFFSET :offset`.
- Aggregated across all three skills (`reading`, `writing`, `speaking`); filter by `skill_type` for per-skill queues. Paginated with LIMIT/OFFSET — never load all 11,000+ words into React state (map standing preference).
- A card is **due** when `now >= next_review_at` (`now` = `Date.now()`, Unix ms). `next_review_at` is stored as Unix ms.
- Due count: `SELECT COUNT(*) FROM user_progress up WHERE up.next_review_at <= :now`, optionally grouped by `v.hsk3_level` for the per-band badge on the band picker; total for the dashboard badge.

### Due-count badge

- Dashboard shows total due count across skills. Band picker shows per-band due count from the grouped query. Badge shows `0` when nothing is due (hidden, not `0`, optional UI choice).

### Session limits

- Max reviews per session: `SESSION_MAX_REVIEWS = 60` (tunable constant). When reached, the session ends with a "session complete" CTA; remaining due cards carry over to the next session.
- Per-skill cap: `SESSION_MAX_PER_SKILL = 20` per skill, so one skill can't dominate a session.
- Counters reset at session start (not tied to calendar day); a session is "reviews remaining" based, not streak-based.

## Rationale

- **Again = reset**: forgetting means restarting the learning curve (reps=0, short interval, lower EF).
- **Hard = small step**: acknowledges difficulty without full reset; modest interval growth (×1.2), EF unchanged.
- **Good = standard SM-2**: baseline pass; interval grows by EF, slight EF decay (−0.14) because "good" is the expected baseline, not a signal of better-than-average memory.
- **Easy = bonus**: stronger memory signal; interval grows faster (×EF×1.3) and EF increases (+0.1, capped at 3.0).

This keeps the four-grade UX simple while remaining faithful to SM-2's core mechanics (repetitions × ease factor interval growth, ease factor adjustment by grade, reset on failure).

## Writing attempt judgment (skill_type: writing)

**Method: both.** A Writing attempt is judged by (1) stroke-order/trajectory deviation of the drawn stroke against the bundled Make Me a Hanzi median path, and (2) the user's self-grade (Again/Hard/Good/Easy).

**Pass threshold (tunable constant):**

- `WRITING_PASS_MAX_DEVIATION_PCT = 20` — drawn stroke must stay within 20% deviation of the median-path length.
- Self-grade must be Hard/Good/Easy; an Again self-grade fails the attempt regardless of accuracy.
- A pass writes progress to `user_progress` (`skill_type='writing'`) via the SM-2 rule above; a fail does not advance.

## Talking attempt correctness (skill_type: speaking)

**Method: hybrid.** STT output is compared against the target Hanzi in order: (1) exact match, (2) fuzzy/Levenshtein similarity, (3) pinyin homophone fallback on mismatch.

**Correct attempt (tunable constant):**

- `TALKING_MIN_CONFIDENCE = 0.6` — STT confidence must be ≥ 0.6.
- Correct if: normalized transcript (spaces/tone marks stripped) == target Hanzi, OR Levenshtein similarity passes threshold, OR pinyin of transcript == pinyin of target.
- Correct → green check, write to `user_progress` (`skill_type='speaking'`) via SM-2, auto-advance. Incorrect → red X + reveal target.

## Acceptance criteria

- [x] Decision recorded (this document)
- [x] docs/SRS_RULES.md updated with the mapping (documentation rule)
- [x] Writing judgment method + pass threshold recorded
- [x] Talking comparison method + correctness bar recorded
- [x] Due-queue aggregation, due-count badge, session limits recorded
