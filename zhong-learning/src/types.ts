export type SkillType = "reading" | "writing" | "speaking";

export interface WordEntry {
  wordId: string;
  hanzi: string;
  pinyin: string;
  english: string;
  level: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  example_sentence: string;
}

export interface ProgressEntry {
  wordId: string;
  skillType: SkillType;
  interval: number;
  ease: number;
  nextReview: number;
  repetitions: number;
}
