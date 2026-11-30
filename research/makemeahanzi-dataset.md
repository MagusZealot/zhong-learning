# Research: Make Me a Hanzi dataset size, median path structure, and bundling filter

Ticket: Wayfinder: Make Me a Hanzi dataset size & filtering for Writing canvas (#5)
Map: Wayfinder map: offline-first HSK 3.0 Chinese app (Bands 1–9) (#1)
Type: research (AFK)
Status: resolved

## Decision

Use **skishore/makemeahanzi** `graphics.txt` as the source of stroke-order median paths for the Writing mode canvas, filtered to HSK Bands 1–9 characters only. Do NOT bundle the raw `graphics.txt` (~31 MB) — pre-process into a compact per-character median JSON keyed by character, containing only HSK characters.

## Size

| File             | Size                         | Contents                                                                                 |
| ---------------- | ---------------------------- | ---------------------------------------------------------------------------------------- |
| `graphics.txt`   | ~30.78 MB (30,778,076 bytes) | JSON lines: `character`, `strokes` (SVG path data), `medians`                            |
| `dictionary.txt` | ~2.57 MB (2,570,140 bytes)   | JSON lines: `character`, `definition`, `pinyin`, `decomposition`, `radical`, `etymology` |
| **Combined**     | **~33.35 MB**                | Over 9,000 simplified + traditional characters                                           |

The full `graphics.txt` is far too large to bundle raw into a React Native app. It must be pre-processed: parse JSON lines, extract `medians` per character, drop `strokes`, keep only HSK characters, output one compact JSON file.

## Median path structure

Each line of `graphics.txt` is a JSON object:

```json
{
  "character": "⺀",
  "strokes": ["M 323 706 ... Z", "..."],
  "medians": [
    [
      [336, 704],
      [450, 666],
      [554, 620],
      [587, 595],
      [614, 558]
    ],
    [
      [317, 548],
      [347, 531],
      [455, 496],
      [543, 456],
      [578, 430],
      [602, 395]
    ]
  ]
}
```

- `medians` is an array, one entry per stroke, in proper stroke order.
- Each stroke's median is a list of `[x, y]` integer pairs — the center line of the stroke.
- Coordinate system: 1024×1024, y decreases downward. To render: `<svg viewBox="0 0 1024 1024"><g transform="scale(1,-1) translate(0,-900)">...</g></svg>`.
- Medians are intended for rough stroke-order animation (the `strokes` field carries full SVG path data for static rendering).

## Filtering for bundling (HSK Bands 1–9 only)

The Writing mode needs stroke-order medians only for characters the user will actually write — i.e., characters appearing in the chosen HSK 3.0 vocabulary dataset (itsyujay/hsk3-vocabulary, ticket #3).

**Filter approach:**

1. Load `hsk3_words.json` (11,000 words) and collect the distinct set of characters from each word's `hanzi` field (and `chars` array if present).
2. Parse `graphics.txt` line by line (streaming, don't load all 31 MB into memory at once).
3. Keep only lines whose `character` is in the HSK character set.
4. For each kept character, extract `medians` (drop `strokes` to save space).
5. Write a compact JSON object: `{ "<char>": [[[x,y],...], ...] }` keyed by character.

**Expected output size:** HSK Bands 1–9 cover roughly 3,000–4,000 distinct characters. Median-only JSON for ~3–4k characters should be a few MB at most — far smaller than the 33 MB raw source.

## License

Make Me a Hanzi `graphics.txt` is derived from Arphic PL KaitiM GB and Arphic PL UKai fonts, released under a permissive license by Arphic Technology (1999). See `COPYING` in the repo. `dictionary.txt` is derived from Unihan and CJKlib. Confirm the exact license terms before bundling (ticket notes: docs rule applies — any schema/data change updates docs/DATABASE.md, docs/SRS_RULES.md, README.md).

## Notes for implementation

- Repo: https://github.com/skishore/makemeahanzi
- Raw files: `graphics.txt`, `dictionary.txt` (JSON lines, one object per line)
- Experimental per-character animated SVGs also available in `svgs/` (named by Unicode codepoint) — an alternative to raw medians if animation is preferred over canvas drawing.
- The Writing mode prototype (ticket #8) will consume the filtered median JSON.
