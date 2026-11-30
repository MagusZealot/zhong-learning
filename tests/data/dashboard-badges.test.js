const initSqlJs = require("sql.js");
const {
  fetchDueTotal,
  fetchDueByLevel,
} = require("../../src/hooks/useProgress");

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

  // Due cards, grouped: level 1 x2, level 2 x1, level 3 x2 => total 5.
  insertProgress(db, "v2", "reading", NOW - 5 * DAY); // level 2
  insertProgress(db, "v1", "reading", NOW - 4 * DAY); // level 1
  insertProgress(db, "v1", "writing", NOW - 3 * DAY); // level 1
  insertProgress(db, "v4", "reading", NOW - 2 * DAY); // level 3
  insertProgress(db, "v5", "writing", NOW - 1 * DAY); // level 3
  // Not due (future next_review_at).
  insertProgress(db, "v3", "speaking", NOW + 5 * DAY); // level 3
}

describe("dashboard badges", () => {
  it("fetchDueTotal returns total due count across all skills", async () => {
    const db = await createDb();
    seed(db);
    expect(await fetchDueTotal(db, NOW)).toBe(5);
  });

  it("fetchDueTotal returns 0 when nothing is due", async () => {
    const db = await createDb();
    seed(db);
    expect(await fetchDueTotal(db, NOW - 10 * DAY)).toBe(0);
  });

  it("fetchDueByLevel returns counts grouped by hsk3_level", async () => {
    const db = await createDb();
    seed(db);
    expect(await fetchDueByLevel(db, NOW)).toEqual({ 1: 2, 2: 1, 3: 2 });
  });

  it("fetchDueByLevel returns empty grouping when nothing is due", async () => {
    const db = await createDb();
    seed(db);
    expect(await fetchDueByLevel(db, NOW - 10 * DAY)).toEqual({});
  });
});
