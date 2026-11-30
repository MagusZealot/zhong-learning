# Writing mode spec

## Prompt state

- Shows Pinyin/English prompt (target meaning/reading), not the Hanzi — the user must produce the character.
- Target Hanzi is hidden until the attempt is judged (or revealed on fail).

## Stroke-order animation vs static paths

- **Both.** The bundled Make Me a Hanzi median data serves two views:
  1. **Stroke-order animation** — plays before the user draws: strokes animate in order (per-stroke duration from bundled median timing), showing the correct stroke sequence and direction. Skippable via a "Skip animation" toggle; off by default for repeat attempts of the same card.
  2. **Static median path** — the full character rendered as a faint reference path (viewBox 0 0 1024 1024, react-native-svg) that the user traces over with react-native-gesture-handler finger drawing.
- Animation is guidance, not judgment: watching it does not write progress. Progress is written only from the traced attempt per the self-grade rule below.

## Attempt judgment

- Method: both — (1) stroke-order/trajectory deviation of the drawn stroke against the bundled median path, and (2) the user's self-grade (Again/Hard/Good/Easy).
- **Pass threshold (tunable constant):** `WRITING_PASS_MAX_DEVIATION_PCT = 20` — drawn stroke must stay within 20% deviation of the median-path length.
- Self-grade must be Hard/Good/Easy; an Again self-grade fails the attempt regardless of accuracy.
- Pass → write to `user_progress` (`skill_type='writing'`) via the SM-2 rule in docs/SRS_RULES.md. Fail → red X + reveal target Hanzi + stroke order; no progress advance.

## Character subset per level

- Per-band exact set: the distinct characters (simplified `hanzi`) appearing in seed-DB vocabulary words whose `hsk3_level == band`. Derived from the seed DB at build time — no new data, no manual curation.
- Band N therefore contains exactly the characters of HSK level N words; characters shared across levels appear in each band where a level-N word uses them.
- Writing canvas bundle: per-character median JSON (strokes dropped, compact), filtered to the band's character set.

## Acceptance criteria

- [x] Decision recorded (this document)
- [x] Both animation + static path decided; animation skippable, off by default on repeat
- [x] Judgment method + pass threshold (WRITING_PASS_MAX_DEVIATION_PCT = 20) recorded in docs/SRS_RULES.md
- [x] Per-band exact character subset decided, derived from seed DB vocabulary
