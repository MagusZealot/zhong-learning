# Research: HSK 3.0 dataset choice for `scripts/seed-db.js`

Ticket: Wayfinder: choose HSK 3.0 dataset for seed DB (#3)
Map: Wayfinder map: offline-first HSK 3.0 Chinese app (Bands 1–9) (#1)
Type: research (AFK)
Status: resolved

## Decision

Use **itsyujay/hsk3-vocabulary** (data version 2026.11.7, schema 2.0.0) as the source for `scripts/seed-db.js`.

## Candidates compared

| Criterion           | itsyujay/hsk3-vocabulary                                             | drkameleon/complete-hsk-vocabulary                              |
| ------------------- | -------------------------------------------------------------------- | --------------------------------------------------------------- |
| Record count        | 11,000 words (300+200+500+1000+1600+1800+5600)                       | Complete across HSK 2.0 + 3.0 (superset; no clean 11,000 count) |
| Levels              | `level`: 1–6 or `"7-9"`                                              | `level`: array of `new-1`..`new-6`, `new-7` codes               |
| Simplified          | `hanzi`                                                              | `simplified`                                                    |
| Traditional         | `traditional`                                                        | `forms[].traditional`                                           |
| Pinyin (tone marks) | `pinyin`                                                             | `forms[].transcriptions.pinyin`                                 |
| Pinyin (numbered)   | `pinyin_numbered`                                                    | `forms[].transcriptions.numeric`                                |
| Definitions         | `en` (single string)                                                 | `forms[].meanings` (array)                                      |
| Part of speech      | `pos_en` (string[])                                                  | `pos` (code array)                                              |
| Example sentences   | `example_zh` / `example_pinyin` / `example_en`                       | none                                                            |
| Example cloze       | `example_cloze`                                                      | none                                                            |
| HSK 2.0 level       | `hsk2_level`                                                         | derivable from `level` array (`old-*`)                          |
| Stable id           | `id` = `hsk3-NNNNN`                                                  | none                                                            |
| License             | CC BY 4.0 (data), MIT (scripts)                                      | MIT                                                             |
| Freshness           | Data 2026.11.7; CLEC HSK syllabus released 2025-11, in force 2026-07 | Copyright 2026 Yanis Zafirópulos                                |
| Bundling permitted  | Yes, with attribution                                                | Yes                                                             |
| Audio               | separate (`LICENSE-AUDIO`, not bundled)                              | n/a                                                             |

## Why itsyujay/hsk3-vocabulary

1. **Direct field map** to the app `vocabulary` schema with minimal transformation — every required field exists at top level with matching semantics (`simplified`, `traditional`, `pinyin`, `pinyin_numbered`, `definitions`, `part_of_speech`, `hsk3_level` 1–6/7, `hsk2_level`).
2. **Example sentences** included (`example_zh/example_pinyin/example_en`), which the map's schema requires (`example_cn/example_pinyin/example_en`). drkameleon has no examples.
3. **Exact level representation**: `level` is `1–6` or `"7-9"`, matching the standing constraint `hsk3_level` 1–6 or 7 = Bands 7–9. drkameleon's `new-*` codes need decoding.
4. **Official source**: word list/pinyin/POS/levels from the CLEC HSK syllabus (2025-11, in force 2026-07); data versioned (2026.11.7) with a `manifest.json` of sha256 per file for integrity checks.
5. **Bundling permitted**: CC BY 4.0 allows bundling with attribution ("HSK 3.0 word data: hsk3-vocabulary by Yujay (hanzidrill.com/open-data), CC BY 4.0.") — add attribution line to README/docs.

## Field map (dataset → app schema)

| App `vocabulary` column | itsyujay field    | Transform                               |
| ----------------------- | ----------------- | --------------------------------------- |
| `id`                    | `id`              | as-is (`hsk3-NNNNN`)                    |
| `simplified`            | `hanzi`           | as-is                                   |
| `traditional`           | `traditional`     | as-is                                   |
| `pinyin`                | `pinyin`          | as-is                                   |
| `pinyin_numbered`       | `pinyin_numbered` | as-is                                   |
| `definitions`           | `en`              | wrap single string in JSON array `[en]` |
| `hsk3_level`            | `level`           | `1–6` as-is; `"7-9"` → `7`              |
| `hsk2_level`            | `hsk2_level`      | as-is                                   |
| `part_of_speech`        | `pos_en`          | as-is (string[])                        |
| `example_cn`            | `example_zh`      | as-is                                   |
| `example_pinyin`        | `example_pinyin`  | as-is                                   |
| `example_en`            | `example_en`      | as-is                                   |

## Acceptance criteria

- [x] Documented field map from chosen dataset to the vocabulary schema (above)
- [x] Confirmed license permits bundling the data in the app (CC BY 4.0, attribution required)

## Notes for implementation

- Download `dist/hsk3_words.json` (all 11,000 words) or per-level `levels/hsk3_level_{1..6,7-9}.json`.
- `source` is always `hsk-syllabus-2025`; `audio_*` and `freq_rank` are null in this release — ignore.
- Attribution line to add: `HSK 3.0 word data: hsk3-vocabulary by Yujay (hanzidrill.com/open-data), CC BY 4.0.`
- Repo: https://github.com/itsyujay/hsk3-vocabulary
