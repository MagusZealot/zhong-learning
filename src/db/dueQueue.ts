import type { BindParams } from "sql.js";
import type { Database } from "./sql";
import { query } from "./sql";
import type { SkillType } from "../srs";

export type DueCard = {
  vocab_id: string;
  skill_type: string;
  status: string;
  ease_factor: number;
  interval_days: number;
  repetitions: number;
  next_review_at: number;
  last_reviewed_at: number | null;
  hsk3_level: number;
  simplified: string;
};

export type DueQueueInput = {
  now: number;
  limit: number;
  offset: number;
  skillType?: SkillType;
};

export type DueCountInput = {
  now: number;
};

export async function fetchDueQueue(
  db: Database,
  { now, limit, offset, skillType }: DueQueueInput
): Promise<DueCard[]> {
  let sql = `
    SELECT
      up.vocab_id,
      up.skill_type,
      up.status,
      up.ease_factor,
      up.interval_days,
      up.repetitions,
      up.next_review_at,
      up.last_reviewed_at,
      v.hsk3_level,
      v.simplified
    FROM user_progress up
    JOIN vocabulary v ON v.id = up.vocab_id
    WHERE up.next_review_at <= ?
  `;
  const params: BindParams = [now];
  if (skillType !== undefined) {
    sql += " AND up.skill_type = ?";
    params.push(skillType);
  }
  sql += " ORDER BY up.next_review_at ASC LIMIT ? OFFSET ?";
  params.push(limit, offset);

  const rows = await query(db, sql, params);
  return rows.map((row) => ({
    vocab_id: String(row.vocab_id ?? ""),
    skill_type: String(row.skill_type ?? ""),
    status: String(row.status ?? ""),
    ease_factor: Number(row.ease_factor ?? 0),
    interval_days: Number(row.interval_days ?? 0),
    repetitions: Number(row.repetitions ?? 0),
    next_review_at: Number(row.next_review_at ?? 0),
    last_reviewed_at:
      row.last_reviewed_at == null ? null : Number(row.last_reviewed_at),
    hsk3_level: Number(row.hsk3_level ?? 0),
    simplified: String(row.simplified ?? ""),
  }));
}

export async function fetchDueCount(
  db: Database,
  { now }: DueCountInput
): Promise<number> {
  const rows = await query(
    db,
    "SELECT COUNT(*) AS total FROM user_progress up WHERE up.next_review_at <= ?",
    [now]
  );
  return Number(rows[0]?.total ?? 0);
}

export async function fetchDueCountByLevel(
  db: Database,
  { now }: DueCountInput
): Promise<Record<number, number>> {
  const rows = await query(
    db,
    "SELECT v.hsk3_level AS level, COUNT(*) AS count FROM user_progress up JOIN vocabulary v ON v.id = up.vocab_id WHERE up.next_review_at <= ? GROUP BY v.hsk3_level",
    [now]
  );
  const result: Record<number, number> = {};
  for (const row of rows) {
    result[Number(row.level)] = Number(row.count ?? 0);
  }
  return result;
}
