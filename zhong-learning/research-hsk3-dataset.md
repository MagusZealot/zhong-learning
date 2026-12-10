# Research findings: HSK 3.0 dataset source

Ticket: https://github.com/MagusZealot/zhong-learning/issues/62
Map: https://github.com/MagusZealot/zhong-learning/issues/60

## Recommendation

**Source: `itsyujay/hsk3-vocabulary` (HanziDrill open data)** — https://github.com/itsyujay/hsk3-vocabulary

Only candidate that is simultaneously complete, permissively licensed, and ships hanzi + tone-mark pinyin + English + example sentences per word.

## Candidate comparison

| Source | Words | Fields | License | Example sentences? | Verdict |
|---|---:|---|---|---|---|
| itsyujay/hsk3-vocabulary | 11,000 | hanzi, pinyin (tones), en, example_zh/pinyin/en, level, id, pos, tags | CC BY 4.0 | Yes | Recommended |
| gushichinese.com | 11,000 | hanzi, pinyin, meaning, exampleChinese/Pinyin/English | CC BY-SA 4.0 | Yes | Rejected — ShareAlike too restrictive |
| bezlant/hsk-3-vocabulary | 10,898 | simplified, traditional, pinyin, level, definitions | CC BY-SA 4.0 | No | Rejected — SA license, no examples |
| chelsea6502/hsk-2025-data | ~11,000 TSV | word, pinyin, pos, level | unstated | No | Rejected — no examples, unclear license |
| koynoyno/hsk3.0-json | levels split | hanzi only | unstated | No | Rejected — incomplete fields |
| krmanik/HSK-3.0 | hanzi arrays | hanzi only | unstated | No | Rejected — no pinyin/english/examples |

## Word counts per level (data version 2026.11.7)

Level 7 in the `WordEntry` schema = Bands 7–9 combined.

| Level | Words | Cumulative |
|---|---:|---:|
| HSK 1 | 300 | 300 |
| HSK 2 | 200 | 500 |
| HSK 3 | 500 | 1,000 |
| HSK 4 | 1,000 | 2,000 |
| HSK 5 | 1,600 | 3,600 |
| HSK 6 | 1,800 | 5,400 |
| HSK 7–9 | 5,600 | 11,000 |
| **Total** | **11,000** | |

## License terms

- Data (all JSON/CSV): **CC BY 4.0** — https://creativecommons.org/licenses/by/4.0/
  - Attribution required: credit, link to license, indicate changes.
  - Suggested credit: `HSK 3.0 word data: hsk3-vocabulary by Yujay (hanzidrill.com/open-data), CC BY 4.0.`
- Scripts: MIT (not needed unless conversion scripts reused).
- Audio: CC BY-NC 4.0, distributed separately — not needed (app uses `window.speechSynthesis`).

## Conversion steps to `WordEntry` schema

Download per-level JSON from `dist/levels/` (or single `dist/hsk3_words.json`), verify sha256 against `dist/manifest.json`, then map:

| `WordEntry` field | Source field |
|---|---|
| `wordId` | `id` (e.g. `hsk3-00001`) |
| `hanzi` | `hanzi` |
| `pinyin` | `pinyin` |
| `english` | `en` |
| `level` | `level` (map "7-9" → 7) |
| `example_sentence` | `example_zh` |

Pipeline:
1. Fetch `dist/levels/hsk3_level_{1..6,7-9}.json`; verify sha256 vs `dist/manifest.json`.
2. Transform via field map; drop extra fields.
3. Assign sequential per-level `wordId` if not reusing `id`.
4. Write result array to `public/data/hsk.json`.
5. Add CC BY 4.0 attribution (README.md, docs/data.md, and/or JSON header comment).
6. Lint/typecheck/build; confirm counts per level match manifest.

## Source URLs

- Repo & README: https://github.com/itsyujay/hsk3-vocabulary
- SOURCES.md: https://raw.githubusercontent.com/itsyujay/hsk3-vocabulary/main/SOURCES.md
- Manifest: https://raw.githubusercontent.com/itsyujay/hsk3-vocabulary/main/dist/manifest.json
- Sample level data: https://raw.githubusercontent.com/itsyujay/hsk3-vocabulary/main/dist/levels/hsk3_level_1.json
- All-words JSON: https://hanzidrill.com/downloads/hsk3_words.json
- Official CLEC syllabus: https://www.chinesetest.cn/syllabus
- CC BY 4.0: https://creativecommons.org/licenses/by/4.0/

## Notes

- Two HSK 3.0 numberings circulate: 2021 standard GF 0025-2021 (11,092 words) and the November 2025 exam syllabus (11,000 words). This dataset follows the 2025 exam syllabus (candidates sit from Dec 2026).
- Dataset `level` "7-9" collapses to schema `level: 7`.
- `en` is non-null in sampled entries; coerce any nulls during conversion.
- Audio not bundled (consistent with docs/data.md).
