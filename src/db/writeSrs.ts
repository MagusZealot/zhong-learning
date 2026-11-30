import type { Database } from "./sql";
import { query, exec } from "./sql";
import {
  updateSrs,
  newProgress,
  DEFAULT_PROGRESS,
  type SrsProgress,
  type Grade,
  type SkillType,
} from "../srs";

export interface RecordGradeInput {
  vocabId: string;
  skillType: SkillType;
  grade: Grade;
  now: number;
}

export async function recordGrade(
  db: Database,
  { vocabId, skillType, grade, now }: RecordGradeInput
): Promise<SrsProgress> {
  const rows = await query(
    db,
    `SELECT status, ease_factor, interval_days, repetitions, next_review_at, last_reviewed_at
     FROM user_progress
     WHERE vocab_id = ? AND skill_type = ?`,
    [vocabId, skillType]
  );
  const row = rows[0];
  const prev: SrsProgress = row
    ? {
        status: String(row.status ?? "new") as SrsProgress["status"],
        ease_factor: Number(row.ease_factor ?? DEFAULT_PROGRESS.ease_factor),
        interval_days: Number(
          row.interval_days ?? DEFAULT_PROGRESS.interval_days
        ),
        repetitions: Number(row.repetitions ?? DEFAULT_PROGRESS.repetitions),
        next_review_at: Number(row.next_review_at ?? now),
        last_reviewed_at:
          row.last_reviewed_at == null ? null : Number(row.last_reviewed_at),
      }
    : newProgress(now);
  const updated = updateSrs(prev, grade, now);

  await exec(
    db,
    `INSERT INTO user_progress (vocab_id, skill_type, status, ease_factor, interval_days, repetitions, next_review_at, last_reviewed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(vocab_id, skill_type) DO UPDATE SET
       status = excluded.status,
       ease_factor = excluded.ease_factor,
       interval_days = excluded.interval_days,
       repetitions = excluded.repetitions,
       next_review_at = excluded.next_review_at,
       last_reviewed_at = excluded.last_reviewed_at`,
    [
      vocabId,
      skillType,
      updated.status,
      updated.ease_factor,
      updated.interval_days,
      updated.repetitions,
      updated.next_review_at,
      updated.last_reviewed_at,
    ]
  );

  return updated;
}
