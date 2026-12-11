# SM-2 review summary — adopted canonical mapping (wayfinder #60, ticket #61)

This file records the "review summary" SM-2 grade mapping referenced in wayfinder map issue
#60 / ticket #61. It resolves the conflict between `docs/srs.md` and the review summary by
adopting the review summary values as the single authoritative spec.

## Context

Wayfinder ticket #61 ("SM-2 grade mapping alignment") surfaced a conflict:

| Area | docs/srs.md + src/srs.ts (in-repo) | Review summary |
|------|-----------------------------------|----------------|
| Again repetitions | 0 | 0 |
| Again interval | 1 day | 1 minute + 1-day fallback |
| Again ease | max(1.3, ease − 0.2) | max(1.3, min(3.0, ease − 0.2)) |
| Hard repetitions | 0 (reset) | unchanged |
| Hard interval | 1 day | max(1, round(interval × ease)) |
| Hard ease | max(1.3, ease − 0.15) | max(1.3, min(3.0, ease − 0.15)) |
| Good first interval | 1 day | 6 days |
| Good subsequent | round(interval × ease) | max(1, round(interval × ease)) |
| Good ease | unchanged | unchanged |
| Easy first interval | 1 day | 4 days |
| Easy subsequent | round(interval × ease × 1.3) | max(1, round(interval × ease × 1.3)) |
| Easy ease | ease + 0.15 (no ceiling) | min(3.0, max(1.3, ease + 0.15)) |
| Ease ceiling | none | 3.0 |

Decision (ticket #61): adopt the review summary values as canonical. `src/srs.ts`,
`docs/srs.md`, `README.md`, and `src/srs.test.ts` were updated accordingly.

## Authoritative mapping

| Grade | repetitions | interval | ease |
|-------|-------------|----------|------|
| Again | 0 | 1 minute (nextReview = now + 60 s; 1-day fallback) | max(1.3, min(3.0, ease − 0.2)) |
| Hard | unchanged | max(1, round(interval × ease)) | max(1.3, min(3.0, ease − 0.15)) |
| Good | +1 | first (reps 0→1): 6 days; else max(1, round(interval × ease)) | unchanged |
| Easy | +1 | first (reps 0→1): 4 days; else max(1, round(interval × ease × 1.3)) | min(3.0, max(1.3, ease + 0.15)) |

- nextReview = Date.now() + interval × 24 × 60 × 60 × 1000 (Again: now + 60 s)
- Ease floor 1.3; ease ceiling 3.0; interval floor 1 day (Again = 1 minute)
- Hard does not reset repetitions
- Again = 1 minute + 1-day fallback
