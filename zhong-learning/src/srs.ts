import type { SkillType } from "./types";

const STORAGE_KEY_PREFIX = "zhong_progress";

const DEFAULT_EASE = 2.5;
const EASE_FLOOR = 1.3;
const EASE_CEILING = 3.0;
const INTERVAL_FLOOR = 1;
const AGAIN_INTERVAL_MS = 60_000;

export type Grade = "again" | "hard" | "good" | "easy";

export interface ProgressEntry {
  wordId: string;
  skillType: SkillType;
  interval: number;
  ease: number;
  nextReview: number;
  repetitions: number;
}

export function progressKey(wordId: string, skillType: SkillType): string {
  return `${STORAGE_KEY_PREFIX}|${wordId}|${skillType}`;
}

export function readProgress(wordId: string, skillType: SkillType): ProgressEntry | null {
  if (typeof localStorage === "undefined") return null;
  const raw = localStorage.getItem(progressKey(wordId, skillType));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ProgressEntry;
  } catch {
    return null;
  }
}

export function writeProgress(entry: ProgressEntry): void {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(progressKey(entry.wordId, entry.skillType), JSON.stringify(entry));
}

export function initialEntry(wordId: string, skillType: SkillType): ProgressEntry {
  const now = Date.now();
  return {
    wordId,
    skillType,
    interval: 0,
    ease: DEFAULT_EASE,
    nextReview: now,
    repetitions: 0,
  };
}

function clamp(value: number): number {
  return Math.min(EASE_CEILING, Math.max(EASE_FLOOR, value));
}

export function applyGrade(entry: ProgressEntry, grade: Grade): ProgressEntry {
  let { interval, ease, repetitions } = entry;
  const now = Date.now();
  let nextReview: number;

  switch (grade) {
    case "again":
      repetitions = 0;
      interval = 1 / 1440;
      ease = clamp(ease - 0.2);
      nextReview = now + AGAIN_INTERVAL_MS;
      break;
    case "hard":
      interval = Math.max(INTERVAL_FLOOR, Math.round(interval * ease));
      ease = clamp(ease - 0.15);
      nextReview = now + interval * 24 * 60 * 60 * 1000;
      break;
    case "good":
      repetitions += 1;
      interval = repetitions === 1 ? 6 : Math.max(INTERVAL_FLOOR, Math.round(interval * ease));
      nextReview = now + interval * 24 * 60 * 60 * 1000;
      break;
    case "easy":
      repetitions += 1;
      interval = repetitions === 1 ? 4 : Math.max(INTERVAL_FLOOR, Math.round(interval * ease * 1.3));
      ease = clamp(ease + 0.15);
      nextReview = now + interval * 24 * 60 * 60 * 1000;
      break;
  }

  return {
    ...entry,
    interval,
    ease,
    repetitions,
    nextReview,
  };
}

export function isDue(entry: ProgressEntry | null): boolean {
  if (!entry) return true;
  return Date.now() >= entry.nextReview;
}

export function isValidProgressEntry(entry: unknown): entry is ProgressEntry {
  if (entry === null || typeof entry !== "object") return false;
  const e = entry as Record<string, unknown>;
  if (typeof e.wordId !== "string" || e.wordId.length === 0) return false;
  if (e.skillType !== "reading" && e.skillType !== "writing" && e.skillType !== "speaking") return false;
  if (typeof e.interval !== "number" || !Number.isFinite(e.interval) || e.interval < 0) return false;
  if (typeof e.ease !== "number" || !Number.isFinite(e.ease) || e.ease < 1.3 || e.ease > 3.0) return false;
  if (typeof e.nextReview !== "number" || !Number.isFinite(e.nextReview)) return false;
  if (
    typeof e.repetitions !== "number" ||
    !Number.isFinite(e.repetitions) ||
    !Number.isInteger(e.repetitions) ||
    e.repetitions < 0
  )
    return false;
  return true;
}
