import { useState } from "react";
import type { SkillType } from "../srs";

export type { SkillType };

export const SESSION_MAX_REVIEWS = 60;
export const SESSION_MAX_PER_SKILL = 20;

export type SessionLimits = {
  remaining: number;
  perSkill: Record<SkillType, number>;
  canReview: (skill: SkillType) => boolean;
  recordReview: (skill: SkillType) => SessionReviewResult;
  start: () => void;
  reset: () => void;
  isComplete: () => boolean;
};

export type SessionReviewResult = {
  ok: boolean;
  sessionComplete: boolean;
  skillBlocked: boolean;
};

function initialState() {
  return {
    remaining: SESSION_MAX_REVIEWS,
    perSkill: { reading: 0, writing: 0, speaking: 0 },
  };
}

export function createSession(): SessionLimits {
  let state = initialState();

  const canReview = (skill: SkillType): boolean =>
    state.remaining > 0 && state.perSkill[skill] < SESSION_MAX_PER_SKILL;

  const recordReview = (skill: SkillType): SessionReviewResult => {
    const blocked = state.perSkill[skill] >= SESSION_MAX_PER_SKILL;
    const complete = state.remaining <= 0;

    if (blocked || complete) {
      return {
        ok: false,
        sessionComplete: complete,
        skillBlocked: blocked,
      };
    }

    state.remaining -= 1;
    state.perSkill[skill] += 1;

    return {
      ok: true,
      sessionComplete: state.remaining === 0,
      skillBlocked: state.perSkill[skill] === SESSION_MAX_PER_SKILL,
    };
  };

  const reset = () => {
    state = initialState();
  };

  const start = reset;

  const isComplete = () => state.remaining <= 0;

  return {
    get remaining() {
      return state.remaining;
    },
    get perSkill() {
      return { ...state.perSkill };
    },
    canReview,
    recordReview,
    start,
    reset,
    isComplete,
  };
}

export function useSessionLimits(): SessionLimits {
  const [session] = useState(createSession);
  return session;
}
