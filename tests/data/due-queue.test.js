const initSqlJs = require("sql.js");
const {
  fetchDueQueue,
  fetchDueCount,
  fetchDueCountByLevel,
} = require("../../src/db/dueQueue");

const NOW = 1_700_000_000_000;
const DAY = 24 * 60 * 60 * 1000;

async function createDb() {
  const SQL = await initSqlJs();
  const db = new SQL.Database();
  db.exec(`
    CREATE TABLE vocabulary (
      id TEXT PRIMARY KEY,
      simplified TEXT NOT NULL,
      traditional TEXT NOT NULL,
      pinyin TEXT NOT NULL,
      pinyin_numbered TEXT NOT NULL,
      definitions TEXT NOT NULL,
      hsk3_level INTEGER NOT NULL,
      hsk2_level INTEGER,
      part_of_speech TEXT NOT NULL,
      example_cn TEXT,
      example_pinyin TEXT,
      example_en TEXT
    );
    CREATE TABLE user_progress (
      vocab_id TEXT NOT NULL,
      skill_type TEXT NOT NULL CHECK (skill_type IN ('reading', 'writing', 'speaking')),
      status TEXT DEFAULT 'new',
      ease_factor REAL DEFAULT 2.5,
      interval_days INTEGER DEFAULT 0,
      repetitions INTEGER DEFAULT 0,
      next_review_at INTEGER NOT NULL,
      last_reviewed_at INTEGER,
      PRIMARY KEY (vocab_id, skill_type),
      FOREIGN KEY (vocab_id) REFERENCES vocabulary(id)
    );
    CREATE INDEX idx_vocabulary_hsk3_level ON vocabulary(hsk3_level);
  `);
  return db;
}

function insertVocab(db, id, level, simplified) {
  db.run(
    "INSERT INTO vocabulary (id, simplified, traditional, pinyin, pinyin_numbered, definitions, hsk3_level, hsk2_level, part_of_speech) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [id, simplified, simplified, "pinyin", "pinyin", "[]", level, null, "[]"]
  );
}

function insertProgress(db, vocabId, skillType, nextReviewAt) {
  db.run(
    "INSERT INTO user_progress (vocab_id, skill_type, status, ease_factor, interval_days, repetitions, next_review_at, last_reviewed_at) VALUES (?, ?, 'reviewing', 2.5, 1, 1, ?, null)",
    [vocabId, skillType, nextReviewAt]
  );
}

function seed(db) {
  insertVocab(db, "v1", 1, "你");
  insertVocab(db, "v2", 2, "大");
  insertVocab(db, "v3", 3, "小");
  insertVocab(db, "v4", 3, "中");
  insertVocab(db, "v5", 3, "水");

  // All due, distinct next_review_at for deterministic ordering.
  insertProgress(db, "v2", "reading", NOW - 5 * DAY); // level 2
  insertProgress(db, "v1", "reading", NOW - 4 * DAY); // level 1
  insertProgress(db, "v1", "writing", NOW - 3 * DAY); // level 1
  insertProgress(db, "v4", "reading", NOW - 2 * DAY); // level 3
  insertProgress(db, "v5", "writing", NOW - 1 * DAY); // level 3
  // Not due (future next_review_at).
  insertProgress(db, "v3", "speaking", NOW + 5 * DAY); // level 3
}

describe("due queue", () => {
  it("filters to next_review_at <= now", async () => {
    const db = await createDb();
    seed(db);
    const rows = await fetchDueQueue(db, { now: NOW, limit: 50, offset: 0 });
    expect(rows).toHaveLength(5);
    expect(rows.every((r) => r.next_review_at <= NOW)).toBe(true);
    const ids = rows.map((r) => r.vocab_id + ":" + r.skill_type);
    expect(ids).not.toContain("v3:speaking");
  });

  it("orders ascending by next_review_at", async () => {
    const db = await createDb();
    seed(db);
    const rows = await fetchDueQueue(db, { now: NOW, limit: 50, offset: 0 });
    const times = rows.map((r) => r.next_review_at);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(times).toEqual([
      NOW - 5 * DAY,
      NOW - 4 * DAY,
      NOW - 3 * DAY,
      NOW - 2 * DAY,
      NOW - 1 * DAY,
    ]);
  });

  it("joins vocabulary columns (hsk3_level, simplified)", async () => {
    const db = await createDb();
    seed(db);
    const rows = await fetchDueQueue(db, { now: NOW, limit: 50, offset: 0 });
    const byVocab = Object.fromEntries(rows.map((r) => [r.vocab_id, r]));
    expect(byVocab.v1.simplified).toBe("你");
    expect(byVocab.v1.hsk3_level).toBe(1);
    expect(byVocab.v2.simplified).toBe("大");
    expect(byVocab.v2.hsk3_level).toBe(2);
    expect(byVocab.v5.simplified).toBe("水");
    expect(byVocab.v5.hsk3_level).toBe(3);
  });

  it("paginates with LIMIT/OFFSET", async () => {
    const db = await createDb();
    seed(db);
    const first = await fetchDueQueue(db, { now: NOW, limit: 2, offset: 0 });
    expect(first).toHaveLength(2);
    expect(first.map((r) => r.vocab_id)).toEqual(["v2", "v1"]);

    const second = await fetchDueQueue(db, { now: NOW, limit: 2, offset: 2 });
    expect(second).toHaveLength(2);
    expect(second.map((r) => r.vocab_id)).toEqual(["v1", "v4"]);

    const last = await fetchDueQueue(db, { now: NOW, limit: 2, offset: 4 });
    expect(last).toHaveLength(1);
    expect(last[0].vocab_id).toBe("v5");

    const empty = await fetchDueQueue(db, { now: NOW, limit: 2, offset: 10 });
    expect(empty).toHaveLength(0);
  });

  it("filters by optional skill_type", async () => {
    const db = await createDb();
    seed(db);
    const rows = await fetchDueQueue(db, {
      now: NOW,
      limit: 50,
      offset: 0,
      skillType: "reading",
    });
    expect(rows).toHaveLength(3);
    expect(rows.every((r) => r.skill_type === "reading")).toBe(true);
    expect(rows.map((r) => r.vocab_id)).toEqual(["v2", "v1", "v4"]);
  });

  it("returns COUNT(*) total due count", async () => {
    const db = await createDb();
    seed(db);
    expect(await fetchDueCount(db, { now: NOW })).toBe(5);
    expect(await fetchDueCount(db, { now: NOW - 10 * DAY })).toBe(0);
  });

  it("returns due count grouped by hsk3_level", async () => {
    const db = await createDb();
    seed(db);
    const byLevel = await fetchDueCountByLevel(db, { now: NOW });
    expect(byLevel).toEqual({ 1: 2, 2: 1, 3: 2 });
  });

  it("returns empty grouping when nothing is due", async () => {
    const db = await createDb();
    seed(db);
    expect(await fetchDueCountByLevel(db, { now: NOW - 10 * DAY })).toEqual({});
  });
});
