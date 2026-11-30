import initSqlJs from "sql.js";
import { Database } from "../../src/db/sql";
import { query, exec } from "../../src/db/sql";
import { recordGrade } from "../../src/db/writeSrs";
import type { SrsProgress } from "../../src/srs";

async function openTestDb(): Promise<Database> {
  const SQL = await initSqlJs();
  const db = new SQL.Database();
  await exec(
    db,
    `CREATE TABLE user_progress (
      vocab_id TEXT NOT NULL,
      skill_type TEXT NOT NULL,
      status TEXT NOT NULL,
      ease_factor REAL NOT NULL,
      interval_days INTEGER NOT NULL,
      repetitions INTEGER NOT NULL,
      next_review_at INTEGER NOT NULL,
      last_reviewed_at INTEGER,
      PRIMARY KEY (vocab_id, skill_type)
    )`
  );
  return db;
}

async function fetchProgress(
  db: Database,
  vocabId: string,
  skillType: string
): Promise<SrsProgress | null> {
  const rows = await query(
    db,
    `SELECT status, ease_factor, interval_days, repetitions, next_review_at, last_reviewed_at
     FROM user_progress WHERE vocab_id = ? AND skill_type = ?`,
    [vocabId, skillType]
  );
  if (rows.length === 0) return null;
  const r = rows[0];
  return {
    status: String(r.status ?? "new") as SrsProgress["status"],
    ease_factor: Number(r.ease_factor),
    interval_days: Number(r.interval_days),
    repetitions: Number(r.repetitions),
    next_review_at: Number(r.next_review_at),
    last_reviewed_at:
      r.last_reviewed_at == null ? null : Number(r.last_reviewed_at),
  };
}

describe("recordGrade", () => {
  it("inserts a new row and returns the updated SRS progress", async () => {
    const db = await openTestDb();
    const now = 1000;
    const updated = await recordGrade(db, {
      vocabId: "vocab-1",
      skillType: "reading",
      grade: "Good",
      now,
    });
    expect(updated.last_reviewed_at).toBe(now);
    expect(updated.status).toBe("reviewing");
    expect(updated.interval_days).toBe(6);

    const row = await fetchProgress(db, "vocab-1", "reading");
    expect(row).not.toBeNull();
    expect(row!.status).toBe("reviewing");
    expect(row!.interval_days).toBe(6);
    expect(row!.next_review_at).toBe(now + 6 * 24 * 60 * 60 * 1000);
  });

  it("upserts (updates) an existing row instead of duplicating", async () => {
    const db = await openTestDb();
    const now = 1000;

    await exec(
      db,
      `INSERT INTO user_progress (vocab_id, skill_type, status, ease_factor, interval_days, repetitions, next_review_at, last_reviewed_at)
       VALUES (?, 'reading', 'new', 2.5, 0, 0, ?, null)`,
      ["vocab-2", now]
    );

    const updated = await recordGrade(db, {
      vocabId: "vocab-2",
      skillType: "reading",
      grade: "Easy",
      now: now + 5000,
    });
    expect(updated.status).toBe("reviewing");
    expect(updated.interval_days).toBe(4);
    expect(updated.ease_factor).toBe(2.6);

    const rows = await query(
      db,
      `SELECT COUNT(*) AS n FROM user_progress WHERE vocab_id = ? AND skill_type = 'reading'`,
      ["vocab-2"]
    );
    expect(Number(rows[0].n)).toBe(1);

    const row = await fetchProgress(db, "vocab-2", "reading");
    expect(row!.status).toBe("reviewing");
    expect(row!.interval_days).toBe(4);
  });

  it("applies different SRS outcomes across grades on an existing row", async () => {
    const db = await openTestDb();
    const now = 1000;
    const vocabId = "vocab-3";
    const skillType = "writing";

    await exec(
      db,
      `INSERT INTO user_progress (vocab_id, skill_type, status, ease_factor, interval_days, repetitions, next_review_at, last_reviewed_at)
       VALUES (?, ?, 'reviewing', 2.5, 10, 2, ?, ?)`,
      [vocabId, skillType, now, now - 1000]
    );

    const again = await recordGrade(db, {
      vocabId,
      skillType,
      grade: "Again",
      now,
    });
    expect(again.status).toBe("learning");
    expect(again.interval_days).toBe(1);
    expect(again.repetitions).toBe(0);

    const hard = await recordGrade(db, {
      vocabId,
      skillType,
      grade: "Hard",
      now: now + 1000,
    });
    expect(hard.status).toBe("reviewing");
    expect(hard.interval_days).toBe(Math.max(1, Math.round(1 * 1.2)));
  });
});
