# DATABASE

Offline-first SQLite database for the HSK 3.0 Chinese learning app. Pre-built at `assets/db/hsk.db` by `scripts/seed-db.js`; the device never parses raw JSON on startup.

## Generation

```bash
node scripts/seed-db.js [input.json] [output.db]
```

- `input.json` — HSK 3.0 words JSON (default: `hsk3_words.json`, from [itsyujay/hsk3-vocabulary](https://github.com/itsyujay/hsk3-vocabulary), CC BY 4.0).
- `output.db` — destination path (default: `assets/db/hsk.db`).

The script reads the chosen dataset, maps its fields to the app schema, and writes a SQLite file with `vocabulary` and `user_progress` tables plus an index on `hsk3_level`.

## Schema

### vocabulary

| Column            | Type             | Notes                                   |
| ----------------- | ---------------- | --------------------------------------- |
| `id`              | TEXT PRIMARY KEY | Stable id `hsk3-NNNNN` from the dataset |
| `simplified`      | TEXT NOT NULL    | Simplified headword                     |
| `traditional`     | TEXT NOT NULL    | Traditional form                        |
| `pinyin`          | TEXT NOT NULL    | Pinyin with tone marks                  |
| `pinyin_numbered` | TEXT NOT NULL    | Pinyin with tone numbers                |
| `definitions`     | TEXT NOT NULL    | JSON array of English definitions       |
| `hsk3_level`      | INTEGER NOT NULL | 1–6, or 7 for Bands 7–9                 |
| `hsk2_level`      | INTEGER          | HSK 2.0 level, nullable                 |
| `part_of_speech`  | TEXT NOT NULL    | JSON array of parts of speech           |
| `example_cn`      | TEXT             | Example sentence in Chinese             |
| `example_pinyin`  | TEXT             | Pinyin of the example                   |
| `example_en`      | TEXT             | English translation of the example      |

Index: `idx_vocabulary_hsk3_level` on `hsk3_level`.

### user_progress

| Column             | Type             | Notes                                |
| ------------------ | ---------------- | ------------------------------------ |
| `vocab_id`         | TEXT NOT NULL    | References `vocabulary.id`           |
| `skill_type`       | TEXT NOT NULL    | `reading` \| `writing` \| `speaking` |
| `status`           | TEXT             | SM-2 status; default `'new'`         |
| `ease_factor`      | REAL             | SM-2 ease factor; default `2.5`      |
| `interval_days`    | INTEGER          | Days until next review; default `0`  |
| `repetitions`      | INTEGER          | SM-2 repetition count; default `0`   |
| `next_review_at`   | INTEGER NOT NULL | Unix ms timestamp of next review     |
| `last_reviewed_at` | INTEGER          | Unix ms timestamp of last review     |

Composite PK: `(vocab_id, skill_type)`.

## Versioning & migration

- `PRAGMA user_version` is stamped into the pre-built DB by `scripts/seed-db.js` (currently `1`). Bump it whenever the schema or the field map changes.
- On app open, the app reads `PRAGMA user_version` and compares it to the expected version baked into the build. On mismatch the bundled `assets/db/hsk.db` is stale: a fresh pre-built DB is shipped via app update/reinstall (the device never parses raw JSON on startup). Re-seeding never runs on device on every launch.
- `user_progress` preservation on re-seed: before regenerating the DB, existing `user_progress` rows are read; after re-seed, rows whose `vocab_id` still exists in the new `vocabulary` are re-inserted (progress for kept words carries over); rows for removed words are dropped. This migration runs on the build/CI machine that produces `assets/db/hsk.db`, not on the device.
- Re-seed rule: only on `user_version` mismatch; never on every install. Any schema change must bump `user_version` in scripts/seed-db.js and document it in this file (docs rule).

## Field map (itsyujay/hsk3-vocabulary → app schema)

| App column        | Dataset field     | Transform                    |
| ----------------- | ----------------- | ---------------------------- |
| `id`              | `id`              | as-is                        |
| `simplified`      | `hanzi`           | as-is                        |
| `traditional`     | `traditional`     | as-is                        |
| `pinyin`          | `pinyin`          | as-is                        |
| `pinyin_numbered` | `pinyin_numbered` | as-is                        |
| `definitions`     | `en`              | wrapped in JSON array `[en]` |
| `hsk3_level`      | `level`           | `1–6` as-is; `"7-9"` → `7`   |
| `hsk2_level`      | `hsk2_level`      | as-is                        |
| `part_of_speech`  | `pos_en`          | as-is (JSON array)           |
| `example_cn`      | `example_zh`      | as-is                        |
| `example_pinyin`  | `example_pinyin`  | as-is                        |
| `example_en`      | `example_en`      | as-is                        |

## License

HSK 3.0 word data: hsk3-vocabulary by Yujay (hanzidrill.com/open-data), CC BY 4.0.
