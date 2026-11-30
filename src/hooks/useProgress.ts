import { useCallback } from "react";
import type { Database } from "../db/sql";
import { query } from "../db/sql";
import { fetchDueCount, fetchDueCountByLevel } from "../db/dueQueue";

export type SkillType = "reading" | "writing" | "speaking";

export type LevelSummary = {
  level: number;
  total: number;
  new_count: number;
  learning: number;
  reviewing: number;
  mastered: number;
};

export function useProgress(db: Database) {
  const fetchSummary = useCallback(
    async (
      skillType: SkillType,
      level: number
    ): Promise<LevelSummary | null> => {
      const rows = await query(
        db,
        `
        SELECT
          v.hsk3_level AS level,
          COUNT(DISTINCT vp.vocab_id) AS total,
          SUM(CASE WHEN vp.status = 'new' THEN 1 ELSE 0 END) AS new_count,
          SUM(CASE WHEN vp.status = 'learning' THEN 1 ELSE 0 END) AS learning,
          SUM(CASE WHEN vp.status = 'reviewing' THEN 1 ELSE 0 END) AS reviewing,
          SUM(CASE WHEN vp.status = 'mastered' THEN 1 ELSE 0 END) AS mastered
        FROM vocabulary v
        LEFT JOIN user_progress vp
          ON vp.vocab_id = v.id AND vp.skill_type = ?
        WHERE v.hsk3_level = ?
        GROUP BY v.hsk3_level
        `,
        [skillType, level]
      );
      return (rows[0] ?? null) as unknown as LevelSummary | null;
    },
    [db]
  );

  return { fetchSummary };
}

export async function fetchDueTotal(
  db: Database,
  now: number
): Promise<number> {
  return fetchDueCount(db, { now });
}

export async function fetchDueByLevel(
  db: Database,
  now: number
): Promise<Record<number, number>> {
  return fetchDueCountByLevel(db, { now });
}

export type Word = {
  id: string;
  simplified: string;
  traditional: string;
  pinyin: string;
  definitions: string;
  part_of_speech: string;
  example_cn: string;
  example_pinyin: string;
  example_en: string;
  hsk3_level: number;
};

export function useWords(db: Database) {
  const fetchWords = useCallback(
    async (skillType: SkillType, level: number): Promise<Word[]> => {
      const hskLevel = level >= 7 ? 7 : level;
      const rows = await query(
        db,
        `
        SELECT id, simplified, traditional, pinyin, definitions, part_of_speech,
          example_cn, example_pinyin, example_en, hsk3_level
        FROM vocabulary
        WHERE hsk3_level = ?
        ORDER BY id
        LIMIT 50
        `,
        [hskLevel]
      );
      return rows.map((r) => ({
        id: String(r.id ?? ""),
        simplified: String(r.simplified ?? ""),
        traditional: String(r.traditional ?? ""),
        pinyin: String(r.pinyin ?? ""),
        definitions: String(r.definitions ?? "[]"),
        part_of_speech: String(r.part_of_speech ?? "[]"),
        example_cn: String(r.example_cn ?? ""),
        example_pinyin: String(r.example_pinyin ?? ""),
        example_en: String(r.example_en ?? ""),
        hsk3_level: Number(r.hsk3_level ?? 0),
      }));
    },
    [db]
  );

  return { fetchWords };
}

export function useBandCharacters(db: Database) {
  const fetchBandCharacters = useCallback(
    async (level: number): Promise<string[]> => {
      const hskLevel = level >= 7 ? 7 : level;
      const rows = await query(
        db,
        `
        SELECT DISTINCT simplified AS hanzi
        FROM vocabulary
        WHERE hsk3_level = ?
        ORDER BY simplified
        `,
        [hskLevel]
      );
      return rows.map((r) => String(r.hanzi ?? ""));
    },
    [db]
  );

  return { fetchBandCharacters };
}
