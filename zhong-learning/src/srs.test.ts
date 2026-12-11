import { vi } from "vitest";
import {
  applyGrade,
  initialEntry,
  isDue,
  progressKey,
  readProgress,
  writeProgress,
} from "./srs";

const NOW = 1_700_000_000_000;
const base = initialEntry("hsk1-001", "reading");

vi.useFakeTimers().setSystemTime(NOW);

describe("progressKey", () => {
  it("builds the localStorage key from wordId and skillType", () => {
    expect(progressKey("hsk1-001", "reading")).toBe("zhong_progress|hsk1-001|reading");
    expect(progressKey("hsk1-001", "writing")).toBe("zhong_progress|hsk1-001|writing");
    expect(progressKey("hsk1-001", "speaking")).toBe("zhong_progress|hsk1-001|speaking");
  });
});

describe("initialEntry", () => {
  it("returns a new entry due immediately with default ease", () => {
    const entry = initialEntry("hsk1-001", "reading");
    expect(entry).toEqual({
      wordId: "hsk1-001",
      skillType: "reading",
      interval: 0,
      ease: 2.5,
      repetitions: 0,
      nextReview: NOW,
    });
  });
});

describe("readProgress / writeProgress round-trip", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("returns null when nothing stored", () => {
    expect(readProgress("hsk1-001", "reading")).toBeNull();
  });

  it("writes then reads back the same entry", () => {
    const entry = initialEntry("hsk1-001", "writing");
    writeProgress(entry);
    expect(readProgress("hsk1-001", "writing")).toEqual(entry);
  });

  it("returns null for malformed JSON", () => {
    localStorage.setItem(progressKey("hsk1-001", "reading"), "{not json");
    expect(readProgress("hsk1-001", "reading")).toBeNull();
  });
});

describe("applyGrade", () => {
  it("again resets reps, sets 1-minute interval, lowers ease with floor", () => {
    const entry = applyGrade({ ...base, ease: 2.0 }, "again");
    expect(entry.repetitions).toBe(0);
    expect(entry.interval).toBeCloseTo(1 / 1440);
    expect(entry.ease).toBe(1.8);
    expect(entry.nextReview).toBe(NOW + 60_000);
  });

  it("again applies ease floor 1.3", () => {
    const entry = applyGrade({ ...base, ease: 1.4 }, "again");
    expect(entry.ease).toBe(1.3);
  });

  it("hard does not reset repetitions", () => {
    const entry = applyGrade({ ...base, repetitions: 3, interval: 5, ease: 2.5 }, "hard");
    expect(entry.repetitions).toBe(3);
    expect(entry.interval).toBe(Math.round(5 * 2.5));
    expect(entry.ease).toBe(2.35);
  });

  it("hard on a fresh word uses the 1-day floor", () => {
    const entry = applyGrade({ ...base, ease: 2.0 }, "hard");
    expect(entry.repetitions).toBe(0);
    expect(entry.interval).toBe(1);
    expect(entry.ease).toBe(1.85);
  });

  it("good on first good sets interval 6 and increments reps", () => {
    const entry = applyGrade({ ...base }, "good");
    expect(entry.repetitions).toBe(1);
    expect(entry.interval).toBe(6);
    expect(entry.ease).toBe(2.5);
  });

  it("good on subsequent cards multiplies interval by ease", () => {
    const entry = applyGrade({ ...base, repetitions: 1, interval: 2 }, "good");
    expect(entry.repetitions).toBe(2);
    expect(entry.interval).toBe(Math.round(2 * 2.5));
    expect(entry.ease).toBe(2.5);
  });

  it("easy on first easy sets interval 4 and increments reps", () => {
    const entry = applyGrade({ ...base }, "easy");
    expect(entry.repetitions).toBe(1);
    expect(entry.interval).toBe(4);
    expect(entry.ease).toBe(2.65);
  });

  it("easy applies ease ceiling 3.0", () => {
    const entry = applyGrade({ ...base, ease: 2.95 }, "easy");
    expect(entry.ease).toBe(3.0);
  });

  it("easy on subsequent cards multiplies interval by ease * 1.3 and raises ease", () => {
    const entry = applyGrade({ ...base, repetitions: 1, interval: 2 }, "easy");
    expect(entry.repetitions).toBe(2);
    expect(entry.interval).toBe(Math.round(2 * 2.5 * 1.3));
    expect(entry.ease).toBe(2.65);
  });

  it("keeps nextReview based on interval days", () => {
    const entry = applyGrade({ ...base, repetitions: 1, interval: 3 }, "good");
    expect(entry.nextReview).toBe(NOW + Math.round(3 * 2.5) * 24 * 60 * 60 * 1000);
  });

  it("applies interval floor of 1 day", () => {
    const entry = applyGrade({ ...base, repetitions: 1, interval: 0 }, "good");
    expect(entry.interval).toBe(1);
  });
});

describe("isDue", () => {
  it("returns true when no entry exists (new word due immediately)", () => {
    expect(isDue(null)).toBe(true);
  });

  it("returns true when nextReview is now or in the past", () => {
    expect(isDue({ ...base, nextReview: NOW })).toBe(true);
    expect(isDue({ ...base, nextReview: NOW - 1000 })).toBe(true);
  });

  it("returns false when nextReview is in the future", () => {
    expect(isDue({ ...base, nextReview: NOW + 1000 })).toBe(false);
  });
});
