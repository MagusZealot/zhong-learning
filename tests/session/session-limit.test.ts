import {
  createSession,
  SESSION_MAX_PER_SKILL,
  SESSION_MAX_REVIEWS,
  SessionLimits,
  SkillType,
} from "../../src/hooks/useSessionLimits";

const SKILLS: SkillType[] = ["reading", "writing", "speaking"];

function fresh(): SessionLimits {
  return createSession();
}

function recordN(
  session: SessionLimits,
  skill: SkillType,
  n: number
): { ok: boolean; sessionComplete: boolean; skillBlocked: boolean }[] {
  const results: {
    ok: boolean;
    sessionComplete: boolean;
    skillBlocked: boolean;
  }[] = [];
  for (let i = 0; i < n; i++) {
    results.push(session.recordReview(skill));
  }
  return results;
}

describe("session limits", () => {
  describe("start / reset", () => {
    it("starts a session with full remaining budget and zero per-skill counts", () => {
      const s = fresh();
      expect(s.remaining).toBe(SESSION_MAX_REVIEWS);
      expect(s.perSkill).toEqual({ reading: 0, writing: 0, speaking: 0 });
      expect(s.isComplete()).toBe(false);
      for (const skill of SKILLS) {
        expect(s.canReview(skill)).toBe(true);
      }
    });

    it("resets counters at session start (not calendar day)", () => {
      const s = fresh();
      recordN(s, "reading", SESSION_MAX_PER_SKILL);
      recordN(s, "writing", SESSION_MAX_PER_SKILL);
      recordN(s, "speaking", SESSION_MAX_PER_SKILL);
      expect(s.remaining).toBe(0);
      expect(s.isComplete()).toBe(true);

      s.reset();
      expect(s.remaining).toBe(SESSION_MAX_REVIEWS);
      expect(s.perSkill).toEqual({ reading: 0, writing: 0, speaking: 0 });
      expect(s.isComplete()).toBe(false);
      for (const skill of SKILLS) {
        expect(s.canReview(skill)).toBe(true);
      }
    });

    it("start() resets the session the same as reset()", () => {
      const s = fresh();
      recordN(s, "reading", 5);
      s.start();
      expect(s.remaining).toBe(SESSION_MAX_REVIEWS);
      expect(s.perSkill.reading).toBe(0);
    });
  });

  describe("per-skill cap (SESSION_MAX_PER_SKILL = 20)", () => {
    it("blocks a skill once it reaches 20 reviews", () => {
      const s = fresh();
      const results = recordN(s, "reading", SESSION_MAX_PER_SKILL);
      expect(results[SESSION_MAX_PER_SKILL - 1].ok).toBe(true);
      expect(s.perSkill.reading).toBe(SESSION_MAX_PER_SKILL);
      expect(s.canReview("reading")).toBe(false);
      expect(s.perSkill).toEqual({ reading: 20, writing: 0, speaking: 0 });
    });

    it("does not exceed the per-skill cap", () => {
      const s = fresh();
      recordN(s, "writing", SESSION_MAX_PER_SKILL);
      const blocked = s.recordReview("writing");
      expect(blocked.ok).toBe(false);
      expect(blocked.skillBlocked).toBe(true);
      expect(s.perSkill.writing).toBe(SESSION_MAX_PER_SKILL);
    });

    it("keeps other skills reviewable when one skill is capped", () => {
      const s = fresh();
      recordN(s, "reading", SESSION_MAX_PER_SKILL);
      expect(s.canReview("reading")).toBe(false);
      expect(s.canReview("writing")).toBe(true);
      expect(s.canReview("speaking")).toBe(true);
    });
  });

  describe("total cap (SESSION_MAX_REVIEWS = 60)", () => {
    it("ends the session with a complete flag once 60 reviews are recorded", () => {
      const s = fresh();
      recordN(s, "reading", 20);
      recordN(s, "writing", 20);
      const last = recordN(s, "speaking", 20);
      expect(s.remaining).toBe(0);
      expect(s.isComplete()).toBe(true);
      expect(last[19].sessionComplete).toBe(true);
    });

    it("blocks all skills once the session is complete", () => {
      const s = fresh();
      recordN(s, "reading", 20);
      recordN(s, "writing", 20);
      recordN(s, "speaking", 20);
      for (const skill of SKILLS) {
        expect(s.canReview(skill)).toBe(false);
      }
    });

    it("rejects further reviews after the session is complete", () => {
      const s = fresh();
      recordN(s, "reading", 20);
      recordN(s, "writing", 20);
      recordN(s, "speaking", 20);
      const after = s.recordReview("reading");
      expect(after.ok).toBe(false);
      expect(after.sessionComplete).toBe(true);
    });
  });

  describe("carry-over behaviour", () => {
    it("leaves room for remaining due cards after one skill is capped", () => {
      const s = fresh();
      recordN(s, "reading", SESSION_MAX_PER_SKILL);
      // Reading is blocked, but the session still has 40 reviews left.
      expect(s.remaining).toBe(SESSION_MAX_REVIEWS - SESSION_MAX_PER_SKILL);
      expect(s.canReview("writing")).toBe(true);
      expect(s.canReview("speaking")).toBe(true);
    });

    it("records reviews across skills until the total cap is hit", () => {
      const s = fresh();
      recordN(s, "reading", 10);
      recordN(s, "writing", 10);
      recordN(s, "speaking", 10);
      expect(s.remaining).toBe(SESSION_MAX_REVIEWS - 30);
      expect(s.perSkill).toEqual({ reading: 10, writing: 10, speaking: 10 });
    });
  });

  describe("recordReview result shape", () => {
    it("returns ok=true for an allowed review", () => {
      const s = fresh();
      const r = s.recordReview("reading");
      expect(r.ok).toBe(true);
      expect(r.sessionComplete).toBe(false);
      expect(r.skillBlocked).toBe(false);
      expect(s.remaining).toBe(SESSION_MAX_REVIEWS - 1);
      expect(s.perSkill.reading).toBe(1);
    });

    it("returns skillBlocked=true when a capped skill is retried", () => {
      const s = fresh();
      recordN(s, "speaking", SESSION_MAX_PER_SKILL);
      const r = s.recordReview("speaking");
      expect(r.ok).toBe(false);
      expect(r.skillBlocked).toBe(true);
      expect(r.sessionComplete).toBe(false);
    });

    it("returns sessionComplete=true when a review would exceed the total cap", () => {
      const s = fresh();
      recordN(s, "reading", SESSION_MAX_PER_SKILL);
      recordN(s, "writing", SESSION_MAX_PER_SKILL);
      recordN(s, "speaking", SESSION_MAX_PER_SKILL);
      const r = s.recordReview("reading");
      expect(r.ok).toBe(false);
      expect(r.sessionComplete).toBe(true);
    });
  });

  describe("documented constants", () => {
    it("SESSION_MAX_REVIEWS is 60", () => {
      expect(SESSION_MAX_REVIEWS).toBe(60);
    });
    it("SESSION_MAX_PER_SKILL is 20", () => {
      expect(SESSION_MAX_PER_SKILL).toBe(20);
    });
  });
});
