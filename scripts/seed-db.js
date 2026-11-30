const initSqlJs = require("sql.js");
const fs = require("fs");
const path = require("path");

async function main() {
  const inputPath = process.argv[2] || "hsk3_words.json";
  const outputPath = process.argv[3] || "assets/db/hsk.db";

  if (!fs.existsSync(inputPath)) {
    throw new Error(`Input file not found: ${inputPath}`);
  }

  const words = JSON.parse(fs.readFileSync(inputPath, "utf8"));
  console.log(`Loaded ${words.length} words from ${inputPath}`);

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

  // Schema version baked into the pre-built DB. Bump this when the schema or
  // field mapping changes; the app reads PRAGMA user_version on open and
  // re-seeds when it mismatches the expected version (see docs/DATABASE.md).
  const SCHEMA_VERSION = 1;
  db.exec(`PRAGMA user_version = ${SCHEMA_VERSION};`);

  const insert = db.prepare(
    `INSERT INTO vocabulary (id, simplified, traditional, pinyin, pinyin_numbered, definitions, hsk3_level, hsk2_level, part_of_speech, example_cn, example_pinyin, example_en)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  db.exec("BEGIN TRANSACTION");
  for (const w of words) {
    const hsk3Level = w.level === "7-9" ? 7 : w.level;
    insert.run([
      w.id,
      w.hanzi,
      w.traditional,
      w.pinyin,
      w.pinyin_numbered,
      JSON.stringify(w.en ? [w.en] : []),
      hsk3Level,
      w.hsk2_level ?? null,
      JSON.stringify(w.pos_en ?? []),
      w.example_zh ?? null,
      w.example_pinyin ?? null,
      w.example_en ?? null,
    ]);
  }
  db.exec("COMMIT");
  insert.free();

  const outDir = path.dirname(outputPath);
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  const data = db.export();
  fs.writeFileSync(outputPath, Buffer.from(data));
  console.log(`Wrote ${outputPath}`);

  db.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
