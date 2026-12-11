# Zhong Learning

Personal HSK 3.0 flashcard web app — a plain Vite + React + TypeScript static site deployed to GitHub Pages at `/zhong-learning/`.

## Stack

- **Build:** Vite + React + TypeScript, static build deployed to GitHub Pages, base `/zhong-learning/`
- **Data:** `public/data/hsk.json` (HSK levels 1–6 individually, level 7 = Bands 7–9), loaded and filtered in memory in the browser
- **Progress:** `localStorage` JSON dictionary keyed by `${wordId}_${skillType}` (`reading` | `writing` | `speaking`), SM-2 intervals, ease factors, next-review timestamps
- **Backup:** JSON Export/Import of the whole progress dictionary (Talking mode)
- **Audio:** `window.speechSynthesis` (`zh-CN`) for Reading; Web Speech API `SpeechRecognition`/`webkitSpeechRecognition` (`zh-CN`) with text fallback for Talking

## Skill modes

- **Reading (Slice 1 MVP):** HSK level selector, Hanzi prompt card → flip revealing Pinyin, English meaning, and example sentence, speech-synthesis audio on reveal, Again/Hard/Good/Easy SM-2 rating, `localStorage` persistence with next-review scheduling.
- **Writing (Slice 2):** Pinyin/English prompt → `hanzi-writer` stroke-order quiz with pass/fail judgment and SM-2 update via `localStorage`.
- **Talking (Slice 3):** Hanzi/Pinyin prompt → browser speech recognition compared against the target Hanzi, SM-2 update via `localStorage`, graceful text-input fallback on unsupported browsers, plus JSON Export/Import backup.

## Data schema (`public/data/hsk.json`)

Each entry:
```json
{
  "wordId": "hsk1-001",
  "hanzi": "你好",
  "pinyin": "nǐ hǎo",
  "english": "hello",
  "level": 1,
  "example_sentence": "你好，我是张三。"
}
```
`level` is `1`–`6` individually, or `7` for Bands 7–9.

## Progress schema (`localStorage`)

Key: `zhong_progress|${wordId}|${skillType}`
```json
{
  "wordId": "hsk1-001",
  "skillType": "reading",
  "interval": 3,
  "ease": 2.5,
  "nextReview": 1733000000000,
  "repetitions": 2
}
```
New words start at `interval: 0`, `ease: 2.5`, `repetitions: 0`, due immediately.

SM-2 grade mapping (Again/Hard/Good/Easy):
- Again: `repetitions = 0`, `interval = 1 minute` (nextReview = now + 60 s; 1-day fallback), `ease = max(1.3, min(3.0, ease - 0.2))`
- Hard: `repetitions` unchanged, `interval = max(1, round(interval * ease))`, `ease = max(1.3, min(3.0, ease - 0.15))`
- Good: `repetitions += 1`, first (reps 0→1) `interval = 6`, else `interval = max(1, round(interval * ease))`, ease unchanged
- Easy: `repetitions += 1`, first (reps 0→1) `interval = 4`, else `interval = max(1, round(interval * ease * 1.3))`, `ease = min(3.0, max(1.3, ease + 0.15))`
`nextReview = Date.now() + interval * 24 * 60 * 60 * 1000` (Again: now + 60 s). Ease floor 1.3, ease ceiling 3.0, interval floor 1 day (Again = 1 minute).

## Export/Import payload

```json
{
  "version": 1,
  "exportedAt": 1733000000000,
  "progress": { "zhong_progress|<wordId>|<skillType>": { ... } }
}
```

## Scripts

- `npm run dev` — start Vite dev server
- `npm run build` — typecheck + production build to `dist/`
- `npm run preview` — preview the production build
- `npm run typecheck` — `tsc --noEmit`

## Deployment

Pushes to `main` build the Vite site and publish it to GitHub Pages via `.github/workflows/deploy-web.yml`.

## Retired

Expo / React Native / Expo Router / SQLite / sql.js / Dexie.js / IndexedDB / EAS builds (pivoted to the static Vite + GitHub Pages stack).
