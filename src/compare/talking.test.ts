import {
  judgeTalking,
  levenshteinDistance,
  similarity,
  exactMatch,
  pinyinHomophoneMatch,
} from "./talking";
import { TALKING_MIN_CONFIDENCE } from "../srs";

describe("levenshteinDistance", () => {
  it("returns 0 for identical strings", () => {
    expect(levenshteinDistance("abc", "abc")).toBe(0);
  });
  it("returns length difference for empty vs non-empty", () => {
    expect(levenshteinDistance("", "abc")).toBe(3);
    expect(levenshteinDistance("abc", "")).toBe(3);
  });
  it("computes edit distance", () => {
    expect(levenshteinDistance("kitten", "sitting")).toBe(3);
  });
});

describe("similarity", () => {
  it("returns 1 for identical strings", () => {
    expect(similarity("abc", "abc")).toBe(1);
  });
  it("returns 0 for completely different equal-length strings", () => {
    expect(similarity("abc", "xyz")).toBe(0);
  });
  it("penalizes length difference", () => {
    expect(similarity("a", "ab")).toBe(0.5);
  });
});

describe("exactMatch", () => {
  it("matches identical transcript and target", () => {
    expect(exactMatch("\u4e2d", "\u4e2d")).toBe(true);
  });
  it("does not match different transcript", () => {
    expect(exactMatch("\u4e2d", "\u5b66")).toBe(false);
  });
});

describe("pinyinHomophoneMatch", () => {
  it("matches homophone characters (zhong = \u4e2d)", () => {
    expect(pinyinHomophoneMatch("\u4e2d", "\u4e2d")).toBe(true);
  });
  it("does not match non-homophones", () => {
    expect(pinyinHomophoneMatch("\u4e2d", "\u5b66")).toBe(false);
  });
  it("returns false for characters not in the pinyin map", () => {
    expect(pinyinHomophoneMatch("\ufffd", "\u4e2d")).toBe(false);
  });
});

describe("judgeTalking", () => {
  const target = "\u4e2d";
  const highConf = 0.9;

  it("exact match at high confidence is correct", () => {
    expect(judgeTalking(target, target, highConf)).toEqual({
      correct: true,
      reason: "exact",
      confidence: highConf,
    });
  });

  it("levenshtein close match is correct", () => {
    const closeTarget = "\u4e2d\u5b66\u6211\u4f60\u597d";
    const closeTranscript = "\u4e2d\u5b66\u6211\u4f60";
    expect(judgeTalking(closeTranscript, closeTarget, highConf).correct).toBe(
      true
    );
    expect(judgeTalking(closeTranscript, closeTarget, highConf).reason).toBe(
      "levenshtein"
    );
  });

  it("homophone fallback is correct", () => {
    expect(judgeTalking("\u4e2d", target, highConf).correct).toBe(true);
  });

  it("below min confidence is not correct regardless of match", () => {
    expect(judgeTalking(target, target, TALKING_MIN_CONFIDENCE - 0.01)).toEqual(
      {
        correct: false,
        reason: "low-confidence",
        confidence: TALKING_MIN_CONFIDENCE - 0.01,
      }
    );
  });

  it("mismatch at high confidence is not correct", () => {
    expect(judgeTalking("\u5b66", target, highConf)).toEqual({
      correct: false,
      reason: "mismatch",
      confidence: highConf,
    });
  });

  it("uses TALKING_MIN_CONFIDENCE from srs", () => {
    expect(TALKING_MIN_CONFIDENCE).toBe(0.6);
  });
});
