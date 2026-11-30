import { WRITING_PASS_MAX_DEVIATION_PCT } from "../srs";
import type { Grade } from "../srs";

export type Point = { x: number; y: number };

export type JudgmentInput = {
  drawnLength: number;
  medianLength: number;
  grade: Grade;
};

export type WritingJudgment = {
  passed: boolean;
  deviationPct: number;
  reason: string;
};

export function computePathLength(points: Point[]): number {
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    length += Math.hypot(dx, dy);
  }
  return length;
}

export function computeDeviationPct(
  drawnLength: number,
  medianLength: number
): number {
  if (!medianLength || medianLength <= 0) return 100;
  return (Math.abs(drawnLength - medianLength) / medianLength) * 100;
}

export function isWritingPass(deviationPct: number, grade: Grade): boolean {
  if (grade === "Again") return false;
  return deviationPct <= WRITING_PASS_MAX_DEVIATION_PCT;
}

export function judgeWriting(input: JudgmentInput): WritingJudgment {
  const deviationPct = computeDeviationPct(
    input.drawnLength,
    input.medianLength
  );
  const passed = isWritingPass(deviationPct, input.grade);

  let reason = "";
  if (input.grade === "Again") {
    reason = "Again self-grade always fails";
  } else if (!passed) {
    reason = `Deviation ${deviationPct.toFixed(1)}% exceeds ${WRITING_PASS_MAX_DEVIATION_PCT}%`;
  }

  return { passed, deviationPct, reason };
}
