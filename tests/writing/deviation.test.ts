import {
  computePathLength,
  computeDeviationPct,
  isWritingPass,
  judgeWriting,
} from "../../src/writing/deviation";

describe("writing deviation / pass judgment", () => {
  it("computes path length from points", () => {
    expect(
      computePathLength([
        { x: 0, y: 0 },
        { x: 3, y: 4 },
      ])
    ).toBe(5);
    expect(computePathLength([])).toBe(0);
    expect(computePathLength([{ x: 0, y: 0 }])).toBe(0);
  });

  it("computes deviation percent", () => {
    expect(computeDeviationPct(100, 100)).toBe(0);
    expect(computeDeviationPct(120, 100)).toBe(20);
    expect(computeDeviationPct(80, 100)).toBe(20);
    expect(computeDeviationPct(10, 0)).toBe(100);
  });

  it("passes when within threshold and grade is not Again", () => {
    expect(isWritingPass(20, "Good")).toBe(true);
    expect(isWritingPass(0, "Hard")).toBe(true);
    expect(isWritingPass(19.9, "Easy")).toBe(true);
  });

  it("fails when deviation exceeds threshold", () => {
    expect(isWritingPass(20.1, "Good")).toBe(false);
    expect(isWritingPass(100, "Hard")).toBe(false);
  });

  it("fails on Again regardless of accuracy", () => {
    expect(isWritingPass(0, "Again")).toBe(false);
    expect(isWritingPass(20, "Again")).toBe(false);
  });

  it("judgeWriting combines deviation and grade", () => {
    const pass = judgeWriting({
      drawnLength: 100,
      medianLength: 100,
      grade: "Good",
    });
    expect(pass.passed).toBe(true);
    expect(pass.deviationPct).toBe(0);

    const again = judgeWriting({
      drawnLength: 100,
      medianLength: 100,
      grade: "Again",
    });
    expect(again.passed).toBe(false);
    expect(again.reason).toBe("Again self-grade always fails");

    const tooFar = judgeWriting({
      drawnLength: 200,
      medianLength: 100,
      grade: "Good",
    });
    expect(tooFar.passed).toBe(false);
    expect(tooFar.deviationPct).toBe(100);
    expect(tooFar.reason).toContain("exceeds 20%");
  });
});
