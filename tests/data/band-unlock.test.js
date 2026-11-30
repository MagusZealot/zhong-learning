const initSqlJs = require("sql.js");
const {
  MASTERY_UNLOCK_PCT,
  computeBandReadingMastery,
  deriveUnlockedBands,
} = require("../../src/db/bandUnlock");

const NOW = 1_700_000_000_000;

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

function insertProgress(db, vocabId, skillType, status) {
  db.run(
    "INSERT INTO user_progress (vocab_id, skill_type, status, ease_factor, interval_days, repetitions, next_review_at, last_reviewed_at) VALUES (?, ?, ?, 2.5, 0, 0, 0, null)",
    [vocabId, skillType, status]
  );
}

function seedReading(db, level, idsWithStatus) {
  idsWithStatus.forEach(({ id, status }, i) => {
    insertVocab(db, id, level, String.fromCharCode(0x4f60 + i));
    insertProgress(db, id, "reading", status);
  });
}

describe("band unlock gating", () => {
  it("MASTERY_UNLOCK_PCT is 80", () => {
    expect(MASTERY_UNLOCK_PCT).toBe(80);
  });

  it("band 1 is unlocked by default", () => {
    expect(deriveUnlockedBands({})).toEqual([1]);
  });

  it("derives unlocked bands as a prefix up to the first band below threshold", () => {
    const pcts = { 1: 90, 2: 80, 3: 50, 4: 100 };
    expect(deriveUnlockedBands(pcts)).toEqual([1, 2, 3]);
  });

  it("computeBandReadingMastery returns 0 when there is no progress", async () => {
    const db = await createDb();
    insertVocab(db, "v1", 1, "你");
    expect(await computeBandReadingMastery(db, 1)).toBe(0);
  });

  it("computeBandReadingMastery returns 0 when nothing is mastered", async () => {
    const db = await createDb();
    insertVocab(db, "v1", 1, "你");
    insertVocab(db, "v2", 1, "大");
    insertProgress(db, "v1", "reading", "new");
    insertProgress(db, "v2", "reading", "learning");
    expect(await computeBandReadingMastery(db, 1)).toBe(0);
  });

  it("computeBandReadingMastery returns percentage of mastered reading words", async () => {
    const db = await createDb();
    // 4 of 5 mastered => 80%.
    insertVocab(db, "v1", 1, "你");
    insertVocab(db, "v2", 1, "大");
    insertVocab(db, "v3", 1, "小");
    insertVocab(db, "v4", 1, "中");
    insertVocab(db, "v5", 1, "水");
    ["v1", "v2", "v3", "v4"].forEach((id) =>
      insertProgress(db, id, "reading", "mastered")
    );
    insertProgress(db, "v5", "reading", "learning");
    expect(await computeBandReadingMastery(db, 1)).toBe(80);
  });

  it("writing/speaking mastery does not gate reading unlock", async () => {
    const db = await createDb();
    insertVocab(db, "v1", 1, "你");
    insertVocab(db, "v2", 1, "大");
    insertVocab(db, "v3", 1, "小");
    insertVocab(db, "v4", 1, "中");
    insertVocab(db, "v5", 1, "水");
    ["v1", "v2", "v3", "v4", "v5"].forEach((id) => {
      insertProgress(db, id, "writing", "mastered");
      insertProgress(db, id, "speaking", "mastered");
    });
    expect(await computeBandReadingMastery(db, 1)).toBe(0);
    expect(deriveUnlockedBands({ 1: 0 })).toEqual([1]);
  });

  it("unlocks band N+1 at >= 80% and keeps it locked below threshold", async () => {
    const db = await createDb();
    seedReading(db, 1, [
      { id: "a", status: "mastered" },
      { id: "b", status: "mastered" },
      { id: "c", status: "mastered" },
      { id: "d", status: "mastered" },
      { id: "e", status: "mastered" },
    ]);
    const pct1 = await computeBandReadingMastery(db, 1);
    expect(pct1).toBeGreaterThanOrEqual(80);
    expect(deriveUnlockedBands({ 1: pct1 })).toEqual([1, 2]);

    seedReading(db, 2, [
      { id: "f", status: "mastered" },
      { id: "g", status: "mastered" },
      { id: "h", status: "mastered" },
      { id: "i", status: "new" },
      { id: "j", status: "new" },
    ]);
    const pct2 = await computeBandReadingMastery(db, 2);
    expect(pct2).toBe(60);
    expect(deriveUnlockedBands({ 1: pct1, 2: pct2 })).toEqual([1, 2]);
  });
});
