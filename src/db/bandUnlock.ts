import type { Database } from "./sql";
import { query } from "./sql";

export const MASTERY_UNLOCK_PCT = 80;

export async function computeBandReadingMastery(
  db: Database,
  band: number
): Promise<number> {
  const rows = await query(
    db,
    `
    SELECT
      COUNT(*) FILTER (WHERE up.status = 'mastered' AND up.skill_type = 'reading') * 100.0
      / COUNT(*) AS pct
    FROM user_progress up
    JOIN vocabulary v ON v.id = up.vocab_id
    WHERE v.hsk3_level = ?
    `,
    [band]
  );
  const value = rows[0]?.pct;
  return value == null ? 0 : Number(value);
}

export function deriveUnlockedBands(
  masteryPcts: Record<number, number>
): number[] {
  const unlocked = new Set<number>([1]);
  for (let n = 1; n <= 8; n++) {
    if (unlocked.has(n) && (masteryPcts[n] ?? 0) >= MASTERY_UNLOCK_PCT) {
      unlocked.add(n + 1);
    }
  }
  return Array.from(unlocked).sort((a, b) => a - b);
}
