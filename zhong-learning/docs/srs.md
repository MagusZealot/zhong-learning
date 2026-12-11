# SRS schema (localStorage)

Progress is stored in `localStorage` as a JSON dictionary keyed by
`zhong_progress|${wordId}|${skillType}` where `skillType` is `reading` |
`writing` | `speaking`.

## Entry shape

```ts
interface ProgressEntry {
  wordId: string;
  skillType: "reading" | "writing" | "speaking";
  interval: number;   // days until next review (Again = 1 minute)
  ease: number;       // ease factor
  nextReview: number; // epoch ms
  repetitions: number;
}
```

## Initial values (new word)

- interval: 0 (due immediately on first encounter)
- ease: 2.5
- repetitions: 0
- nextReview: now

## Grade → SM-2 mapping (Again / Hard / Good / Easy)

| Grade | repetitions | interval | ease |
|-------|-------------|----------|------|
| Again | 0 | 1 minute (nextReview = now + 60 s; 1-day fallback) | max(1.3, min(3.0, ease − 0.2)) |
| Hard | unchanged | max(1, round(interval × ease)) | max(1.3, min(3.0, ease − 0.15)) |
| Good | +1 | first (reps 0→1): 6 days; else max(1, round(interval × ease)) | unchanged |
| Easy | +1 | first (reps 0→1): 4 days; else max(1, round(interval × ease × 1.3)) | min(3.0, max(1.3, ease + 0.15)) |

- nextReview = Date.now() + interval × 24 × 60 × 60 × 1000 (Again: now + 60 s)
- Ease floor 1.3; ease ceiling 3.0; interval floor 1 day (Again = 1 minute)
- Again = 1 minute + 1-day fallback; Hard does not reset repetitions

## Export / Import payload

```json
{
  "version": 1,
  "exportedAt": <epoch ms>,
  "progress": { "zhong_progress|<wordId>|<skillType>": ProgressEntry }
}
```

Import validates `version === 1` and merges/overwrites the localStorage dictionary.
