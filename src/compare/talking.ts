import { TALKING_MIN_CONFIDENCE } from "../srs";

export type TalkingJudgment = {
  correct: boolean;
  reason: "exact" | "levenshtein" | "homophone" | "low-confidence" | "mismatch";
  confidence: number;
};

export const TALKING_LEVENSHTEIN_THRESHOLD = 0.8;

// Common HSK simplified characters mapped to pinyin WITHOUT tones, used only for
// the homophone fallback. Characters absent from the map yield no homophone match.
const PINYIN_MAP: Record<string, string> = {
  "\u4e2d": "zhong",
  "\u5b66": "xue",
  "\u6211": "wo",
  "\u4f60": "ni",
  "\u597d": "hao",
  "\u770b": "kan",
  "\u8bf7": "qing",
  "\u8bdd": "hua",
  "\u5403": "chi",
  "\u5427": "ba",
  "\u90a3": "na",
  "\u4e16": "shi",
  "\u754c": "jie",
  "\u5929": "tian",
  "\u5348": "wu",
  "\u9999": "xiang",
  "\u5c14": "yi",
  "\u5b8c": "wan",
  "\u53f7": "hao",
  "\u624b": "shou",
  "\u5934": "tou",
  "\u809d": "bei",
  "\u53f0": "tai",
  "\u5357": "nan",
  "\u5317": "bei",
  "\u4eac": "jing",
  "\u6e56": "hu",
  "\u6d32": "nan",
  "\u4e0a": "shang",
  "\u4e0b": "xia",
  "\u5de6": "zuo",
  "\u53f3": "you",
  "\u9752": "qing",
  "\u9ed1": "hei",
  "\u767d": "bai",
  "\u7ea2": "hong",
  "\u7ed4": "lv",
  "\u8272": "se",
  "\u592a": "tai",
  "\u5e02": "shi",
  "\u5e97": "dian",
  "\u4e3b": "zhu",
  "\u8bbe": "bei",
  "\u5907": "bei",
  "\u7f16": "bian",
  "\u5199": "xie",
  "\u8bf4": "shuo",
  "\u8c01": "dong",
  "\u8003": "kao",
  "\u7528": "yong",
};

function stripTones(pinyin: string): string {
  return pinyin
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function toPinyin(char: string): string {
  return stripTones(PINYIN_MAP[char] ?? "");
}

export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = [];
  for (let i = 0; i <= m; i++) {
    dp[i] = [i];
  }
  for (let j = 0; j <= n; j++) {
    dp[0][j] = j;
  }
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

export function similarity(a: string, b: string): number {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  return 1 - levenshteinDistance(a, b) / maxLen;
}

export function exactMatch(transcript: string, target: string): boolean {
  return transcript === target;
}

export function pinyinHomophoneMatch(
  transcript: string,
  target: string
): boolean {
  const tPinyin = transcript.split("").map(toPinyin).join("");
  const sPinyin = target.split("").map(toPinyin).join("");
  return tPinyin.length > 0 && tPinyin === sPinyin;
}

export function judgeTalking(
  transcript: string,
  target: string,
  confidence: number,
  {
    levenshteinThreshold = TALKING_LEVENSHTEIN_THRESHOLD,
  }: { levenshteinThreshold?: number } = {}
): TalkingJudgment {
  if (confidence < TALKING_MIN_CONFIDENCE) {
    return { correct: false, reason: "low-confidence", confidence };
  }
  if (exactMatch(transcript, target)) {
    return { correct: true, reason: "exact", confidence };
  }
  if (similarity(transcript, target) >= levenshteinThreshold) {
    return { correct: true, reason: "levenshtein", confidence };
  }
  if (pinyinHomophoneMatch(transcript, target)) {
    return { correct: true, reason: "homophone", confidence };
  }
  return { correct: false, reason: "mismatch", confidence };
}
