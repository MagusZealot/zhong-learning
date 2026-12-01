# Writing median data bundle — research findings

Ticket: Wayfinder: Writing median data bundle — source, HSK 1–9 filtering, compact JSON (#34)

## Source

- **skishore/makemeahanzi** — https://github.com/skishore/makemeahanzi
  - Free, open-source Chinese character data: dictionary + stroke-order vector graphics for 9000+ simplified and traditional characters.
  - Data split into two files because sources have different licenses:
    - `dictionary.txt` — derived from Unihan and CJKlib.
    - `graphics.txt` + `svgs.tar.gz` — derived from Arphic PL KaitiM GB / Arphic PL UKai fonts (permissive license, Arphic Technology, 1999). See `COPYING`.
- Raw `graphics.txt`: https://raw.githubusercontent.com/skishore/makemeahanzi/master/graphics.txt (29.4 MB, line-delimited JSON).

## Format (primary source: makemeahanzi README)

Both files are `\n`-separated lists of JSON objects, joined on the common key `character`, always in the same order.

`graphics.txt` keys:

- `character` — Unicode character (required).
- `strokes` — list of SVG path data per stroke, ordered by proper stroke order. Laid out on a 1024×1024 coordinate system: upper-left (0, 900), lower-right (1024, -124). The y-axis **decreases** as you move downward. Render with:
  ```svg
  <svg viewBox="0 0 1024 1024">
    <g transform="scale(1, -1) translate(0, -900)">
      <path d="STROKE[0] DATA"></path>
      ...
    </g>
  </svg>
  ```
- `medians` — a list of stroke medians in the same coordinate system as the paths. Each median is a list of `[x, y]` integer pairs; the list is as long as the `strokes` list. Medians are the center line of each stroke — usable for a rough stroke-order animation.

## Filtering rule (HSK Bands 1–9)

Per the repo's existing writing spec (`research/writing-spec.md`) and `docs/DATABASE.md`:

- The Writing characters for band N = the distinct simplified `hanzi` appearing in seed-DB vocabulary words whose `hsk3_level == band`.
- `hsk3_level` is 1–6 as-is; `"7-9"` maps to 7 (Bands 7–9 share level 7 in the seed DB).
- Derive the per-band character set from the seed DB at build time — no new data, no manual curation.
- For each band character, look up its entry in `graphics.txt` by `character` key and extract `medians` (and optionally `strokes`).

## Bundle format

Compact per-character JSON under `assets/writing/medians/<simplifiedChar>.json`, containing at minimum the `medians` array (stroke center lines). Optionally include `strokes` for the static reference path. One file per character; keyed by the simplified Hanzi character itself (matches how `Writing.tsx` loads `assets/writing/medians/${simplifiedChar}.json`).

## Bundling approach (recommendation)

Write a build/CI script (node) that:

1. Reads `assets/db/hsk.db` (or the seed-DB vocabulary JSON) and collects distinct simplified characters per `hsk3_level` 1–7.
2. Parses `graphics.txt` (line-delimited JSON) into a `character` → `{ strokes, medians }` map.
3. Emits `assets/writing/medians/<char>.json` for every band character, containing `{ character, medians, strokes? }`.
4. Confirms row count / coverage: every band character has a matching `graphics.txt` entry; log any missing characters.

Notes:

- `graphics.txt` is 29 MB — do not ship it raw to the device; pre-process into the compact per-character bundle at build time.
- Medians are "rough" for animation (per README); the static reference path should use `strokes` (full stroke geometry), deviation judged against drawn length per `WRITING_PASS_MAX_DEVIATION_PCT = 20` (docs/SRS_RULES.md).
- License: `graphics.txt` derives from Arphic fonts under a permissive 1999 license; review `COPYING` before shipping.

## Sources

- https://github.com/skishore/makemeahanzi (README format, keys, coordinate system, licenses)
- https://raw.githubusercontent.com/skishore/makemeahanzi/master/graphics.txt (raw data)
- docs/DATABASE.md (seed DB schema, hsk3_level mapping, itsyujay/hsk3-vocabulary)
- research/writing-spec.md (per-band character subset, derived from seed DB)
