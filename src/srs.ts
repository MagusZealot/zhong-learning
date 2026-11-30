export type SkillType = "reading" | "writing" | "speaking";

export type Grade = "Again" | "Hard" | "Good" | "Easy";

export type SrsProgress = {
  status: "new" | "learning" | "reviewing" | "mastered";
  ease_factor: number;
  interval_days: number;
  repetitions: number;
  next_review_at: number;
  last_reviewed_at: number | null;
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const RELEARN_MS = 60 * 1000; // 1 minute

const EF_MIN = 1.3;
const EF_MAX = 3.0;

export const DEFAULT_PROGRESS: SrsProgress = {
  status: "new",
  ease_factor: 2.5,
  interval_days: 0,
  repetitions: 0,
  next_review_at: 0,
  last_reviewed_at: null,
};

// Tunable constants documented in docs/SRS_RULES.md (#14, #15).
export const WRITING_PASS_MAX_DEVIATION_PCT = 20;
export const TALKING_MIN_CONFIDENCE = 0.6;

function clampEf(ef: number): number {
  return Math.min(EF_MAX, Math.max(EF_MIN, ef));
}

export function newProgress(now: number): SrsProgress {
  return {
    ...DEFAULT_PROGRESS,
    next_review_at: now,
  };
}

export function updateSrs(
  progress: SrsProgress,
  grade: Grade,
  now: number
): SrsProgress {
  const {
    status,
    ease_factor: ef,
    interval_days: interval,
    repetitions: reps,
  } = progress;
  let newReps = reps + 1;
  const nextEf = clampEf(ef);

  let newStatus = status;
  let newInterval = interval;
  let newEf = nextEf;
  let nextReviewAt = now;

  switch (grade) {
    case "Again": {
      newStatus = "learning";
      newReps = 0;
      newInterval = 1;
      newEf = clampEf(ef - 0.2);
      nextReviewAt = now + RELEARN_MS;
      break;
    }
    case "Hard": {
      newStatus = "reviewing";
      newInterval = reps === 0 ? 1 : Math.max(1, Math.round(interval * 1.2));
      nextReviewAt = now + newInterval * MS_PER_DAY;
      break;
    }
    case "Good": {
      newStatus = "reviewing";
      newInterval = newReps === 1 ? 6 : Math.round(interval * nextEf);
      newEf = clampEf(ef - 0.14);
      nextReviewAt = now + newInterval * MS_PER_DAY;
      break;
    }
    case "Easy": {
      newStatus = "reviewing";
      newInterval = reps === 0 ? 4 : Math.round(interval * nextEf * 1.3);
      newEf = clampEf(ef + 0.1);
      nextReviewAt = now + newInterval * MS_PER_DAY;
      break;
    }
  }

  // Status transition: a reviewing card stable at a month+ interval is mastered.
  if (newStatus === "reviewing" && newInterval >= 30) {
    newStatus = "mastered";
  }

  return {
    status: newStatus,
    ease_factor: newEf,
    interval_days: newInterval,
    repetitions: newReps,
    next_review_at: nextReviewAt,
    last_reviewed_at: now,
  };
}

export function isDue(progress: SrsProgress, now: number): boolean {
  return now >= progress.next_review_at;
}
