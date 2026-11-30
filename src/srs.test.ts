import {
  DEFAULT_PROGRESS,
  newProgress,
  updateSrs,
  isDue,
  SrsProgress,
  WRITING_PASS_MAX_DEVIATION_PCT,
  TALKING_MIN_CONFIDENCE,
} from "./srs";

const NOW = 1_700_000_000_000;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function progress(overrides: Partial<SrsProgress>): SrsProgress {
  return { ...newProgress(NOW), ...overrides };
}

describe("SRS defaults (new card)", () => {
  it("returns the documented defaults", () => {
    expect(DEFAULT_PROGRESS).toEqual({
      status: "new",
      ease_factor: 2.5,
      interval_days: 0,
      repetitions: 0,
      next_review_at: 0,
      last_reviewed_at: null,
    });
  });

  it("newProgress sets due now", () => {
    const p = newProgress(NOW);
    expect(p.status).toBe("new");
    expect(p.next_review_at).toBe(NOW);
    expect(p.last_reviewed_at).toBeNull();
  });
});

describe("Again (reset)", () => {
  it("new card: status learning, reps 0, interval 1, EF-0.2, due in 1 minute", () => {
    const p = updateSrs(newProgress(NOW), "Again", NOW);
    expect(p.status).toBe("learning");
    expect(p.repetitions).toBe(0);
    expect(p.interval_days).toBe(1);
    expect(p.ease_factor).toBe(2.3);
    expect(p.next_review_at).toBe(NOW + 60_000);
    expect(p.last_reviewed_at).toBe(NOW);
  });

  it("clamps EF at minimum 1.3", () => {
    const p = updateSrs(progress({ ease_factor: 1.4 }), "Again", NOW);
    expect(p.ease_factor).toBe(1.3);
  });

  it("reviewing card: Again resets to learning", () => {
    const p = updateSrs(
      progress({ status: "reviewing", repetitions: 5, interval_days: 20 }),
      "Again",
      NOW
    );
    expect(p.status).toBe("learning");
    expect(p.repetitions).toBe(0);
    expect(p.interval_days).toBe(1);
  });
});

describe("Hard (small step)", () => {
  it("new card (reps 0): status reviewing, reps 1, interval 1, EF unchanged", () => {
    const p = updateSrs(newProgress(NOW), "Hard", NOW);
    expect(p.status).toBe("reviewing");
    expect(p.repetitions).toBe(1);
    expect(p.interval_days).toBe(1);
    expect(p.ease_factor).toBe(2.5);
    expect(p.next_review_at).toBe(NOW + 1 * MS_PER_DAY);
  });

  it("existing card: interval x1.2, EF unchanged", () => {
    const p = updateSrs(
      progress({ status: "reviewing", repetitions: 2, interval_days: 10 }),
      "Hard",
      NOW
    );
    expect(p.status).toBe("reviewing");
    expect(p.repetitions).toBe(3);
    expect(p.interval_days).toBe(Math.round(10 * 1.2)); // 12
    expect(p.ease_factor).toBe(2.5);
    expect(p.next_review_at).toBe(NOW + 12 * MS_PER_DAY);
  });

  it("Hard never drops interval below 1", () => {
    const p = updateSrs(
      progress({ status: "reviewing", repetitions: 1, interval_days: 0 }),
      "Hard",
      NOW
    );
    expect(p.interval_days).toBe(Math.max(1, Math.round(0 * 1.2))); // 1
  });
});

describe("Good (standard SM-2)", () => {
  it("new card (reps 0): status reviewing, reps 1, interval 6, EF-0.14", () => {
    const p = updateSrs(newProgress(NOW), "Good", NOW);
    expect(p.status).toBe("reviewing");
    expect(p.repetitions).toBe(1);
    expect(p.interval_days).toBe(6);
    expect(p.ease_factor).toBe(2.36); // 2.5 - 0.14
    expect(p.next_review_at).toBe(NOW + 6 * MS_PER_DAY);
  });

  it("existing card: interval x EF, EF-0.14", () => {
    const p = updateSrs(
      progress({ status: "reviewing", repetitions: 2, interval_days: 10 }),
      "Good",
      NOW
    );
    expect(p.repetitions).toBe(3);
    expect(p.interval_days).toBe(Math.round(10 * 2.5)); // 25
    expect(p.ease_factor).toBe(2.36);
  });

  it("existing card below 30 stays reviewing after Good", () => {
    // round(10 * 2.5) = 25 < 30, so stays reviewing.
    const p = updateSrs(
      progress({ status: "reviewing", repetitions: 2, interval_days: 10 }),
      "Good",
      NOW
    );
    expect(p.status).toBe("reviewing");
  });

  it("clamps EF at minimum 1.3", () => {
    const p = updateSrs(
      progress({ ease_factor: 1.3, status: "reviewing" }),
      "Good",
      NOW
    );
    expect(p.ease_factor).toBe(1.3);
  });
});

describe("Easy (bonus)", () => {
  it("new card (reps 0): status reviewing, reps 1, interval 4, EF+0.1 capped 3.0", () => {
    const p = updateSrs(newProgress(NOW), "Easy", NOW);
    expect(p.status).toBe("reviewing");
    expect(p.repetitions).toBe(1);
    expect(p.interval_days).toBe(4);
    expect(p.ease_factor).toBe(2.6);
    expect(p.next_review_at).toBe(NOW + 4 * MS_PER_DAY);
  });

  it("existing card: interval x EF x 1.3, EF+0.1 capped 3.0", () => {
    const p = updateSrs(
      progress({ status: "reviewing", repetitions: 2, interval_days: 10 }),
      "Easy",
      NOW
    );
    expect(p.repetitions).toBe(3);
    expect(p.interval_days).toBe(Math.round(10 * 2.5 * 1.3)); // 33
    expect(p.ease_factor).toBe(2.6);
  });

  it("clamps EF at maximum 3.0", () => {
    const p = updateSrs(
      progress({ ease_factor: 3.0, status: "reviewing" }),
      "Easy",
      NOW
    );
    expect(p.ease_factor).toBe(3.0);
  });
});

describe("status transitions", () => {
  it("reviewing card reaching interval >= 30 becomes mastered", () => {
    const p = updateSrs(
      progress({ status: "reviewing", repetitions: 5, interval_days: 30 }),
      "Good",
      NOW
    );
    expect(p.status).toBe("mastered");
  });

  it("Again never yields mastered", () => {
    const p = updateSrs(
      progress({ status: "reviewing", repetitions: 5, interval_days: 60 }),
      "Again",
      NOW
    );
    expect(p.status).toBe("learning");
  });
});

describe("isDue", () => {
  it("returns true when now >= next_review_at", () => {
    const p = { ...newProgress(NOW), next_review_at: NOW };
    expect(isDue(p, NOW)).toBe(true);
    expect(isDue(p, NOW + 1)).toBe(true);
  });

  it("returns false when now < next_review_at", () => {
    const p = { ...newProgress(NOW), next_review_at: NOW + 100_000 };
    expect(isDue(p, NOW)).toBe(false);
  });
});

describe("documented constants", () => {
  it("WRITING_PASS_MAX_DEVIATION_PCT is 20", () => {
    expect(WRITING_PASS_MAX_DEVIATION_PCT).toBe(20);
  });

  it("TALKING_MIN_CONFIDENCE is 0.6", () => {
    expect(TALKING_MIN_CONFIDENCE).toBe(0.6);
  });
});
