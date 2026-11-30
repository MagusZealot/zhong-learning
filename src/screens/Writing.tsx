import { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
// eslint-disable-next-line import/no-unresolved
import { Svg, Path, G, Circle, Defs, Use } from "react-native-svg";
// eslint-disable-next-line import/no-unresolved
import { PanGestureHandler, State } from "react-native-gesture-handler";
import type { Database } from "../db/sql";
import { query, exec } from "../db/sql";
import {
  WRITING_PASS_MAX_DEVIATION_PCT,
  updateSrs,
  newProgress,
  type SrsProgress,
  type Grade,
} from "../srs";
import {
  computePathLength,
  computeDeviationPct,
  judgeWriting,
  type Point,
} from "../writing/deviation";
import type { Word } from "../hooks/useProgress";
import { useBandCharacters } from "../hooks/useProgress";

const CANVAS_SIZE = 300;
const VIEWBOX = 1024;
const SCALE = VIEWBOX / CANVAS_SIZE;

// Placeholder static median reference path (viewBox 0 0 1024 1024).
// In production this is bundled Make Me a Hanzi median data per character.
const MEDIAN_PATH_D =
  "M 140 140 L 884 140 L 884 884 L 140 884 Z M 300 300 L 724 724 M 724 300 L 300 724";

const GRADES: Grade[] = ["Again", "Hard", "Good", "Easy"];
const GRADE_LABELS: Record<Grade, string> = {
  Again: "Again",
  Hard: "Hard",
  Good: "Good",
  Easy: "Easy",
};

type Phase = "prompt" | "animating" | "drawing" | "grading" | "judged";

type Props = {
  db: Database;
  word: Word;
  onBack: () => void;
};

export function Writing({ db, word, onBack }: Props) {
  const { fetchBandCharacters } = useBandCharacters(db);
  const targetHanzi = word.simplified;
  const band = word.hsk3_level >= 7 ? 7 : word.hsk3_level;

  const [bandCharacters, setBandCharacters] = useState<string[]>([]);
  const [phase, setPhase] = useState<Phase>("prompt");
  const [attemptCount, setAttemptCount] = useState(0);
  const [animationEnabled, setAnimationEnabled] = useState(true);
  const [animProgress, setAnimProgress] = useState(0);
  const [drawnPoints, setDrawnPoints] = useState<Point[]>([]);
  const [drawnLength, setDrawnLength] = useState(0);
  const [medianLength, setMedianLength] = useState(0);
  const [deviationPct, setDeviationPct] = useState(0);
  const [grade, setGrade] = useState<Grade | null>(null);
  const [judgment, setJudgment] = useState<ReturnType<
    typeof judgeWriting
  > | null>(null);
  const [showHanzi, setShowHanzi] = useState(false);
  const [loading, setLoading] = useState(true);

  const isRepeatAttempt = attemptCount > 0;

  useEffect(() => {
    setAnimationEnabled(!isRepeatAttempt);
  }, [isRepeatAttempt]);

  useEffect(() => {
    (async () => {
      const chars = await fetchBandCharacters(band);
      setBandCharacters(chars);
      setMedianLength(computePathLength(parsePathPoints(MEDIAN_PATH_D)));
      setLoading(false);
    })();
  }, [band, fetchBandCharacters]);

  // Stroke-order animation (guidance only, does not write progress).
  useEffect(() => {
    if (phase !== "animating") return;
    let t = 0;
    const id = setInterval(() => {
      t += 4;
      setAnimProgress(Math.min(100, t));
      if (t >= 100) {
        clearInterval(id);
        setPhase("drawing");
      }
    }, 30);
    return () => clearInterval(id);
  }, [phase]);

  const handleBack = useCallback(() => {
    setPhase("prompt");
    setAttemptCount(0);
    setGrade(null);
    setJudgment(null);
    setShowHanzi(false);
    setDrawnPoints([]);
    setDrawnLength(0);
    setDeviationPct(0);
    setAnimProgress(0);
    onBack();
  }, [onBack]);

  const handleStart = useCallback(() => {
    setDrawnPoints([]);
    setDrawnLength(0);
    setDeviationPct(0);
    setGrade(null);
    setJudgment(null);
    setShowHanzi(false);
    setAnimProgress(0);
    if (animationEnabled) {
      setPhase("animating");
    } else {
      setPhase("drawing");
    }
  }, [animationEnabled]);

  const handleSkipAnimation = useCallback(() => {
    setPhase("drawing");
  }, []);

  const handlePanStart = useCallback(() => {
    setDrawnPoints([]);
  }, []);

  const handlePanMove = useCallback(
    (e: { nativeEvent: { x: number; y: number } }) => {
      const { x, y } = e.nativeEvent;
      const pt: Point = { x: x * SCALE, y: y * SCALE };
      setDrawnPoints((prev) => [...prev, pt]);
    },
    []
  );

  const handlePanEnd = useCallback(() => {
    const points = drawnPoints;
    if (points.length < 2) return;
    const length = computePathLength(points);
    setDrawnLength(length);
    setDeviationPct(computeDeviationPct(length, medianLength));
    setPhase("grading");
  }, [drawnPoints, medianLength]);

  const saveWritingProgress = useCallback(
    async (g: Grade) => {
      const now = Date.now();
      const rows = await query(
        db,
        "SELECT status, ease_factor, interval_days, repetitions, next_review_at, last_reviewed_at FROM user_progress WHERE vocab_id = ? AND skill_type = 'writing'",
        [word.id]
      );
      let prev: SrsProgress | null = null;
      if (rows[0]) {
        prev = {
          status: rows[0].status as SrsProgress["status"],
          ease_factor: Number(rows[0].ease_factor),
          interval_days: Number(rows[0].interval_days),
          repetitions: Number(rows[0].repetitions),
          next_review_at: Number(rows[0].next_review_at),
          last_reviewed_at:
            rows[0].last_reviewed_at == null
              ? null
              : Number(rows[0].last_reviewed_at),
        };
      }
      const updated = updateSrs(prev ?? newProgress(now), g, now);
      await exec(
        db,
        "INSERT OR REPLACE INTO user_progress (vocab_id, skill_type, status, ease_factor, interval_days, repetitions, next_review_at, last_reviewed_at) VALUES (?, 'writing', ?, ?, ?, ?, ?, ?)",
        [
          word.id,
          updated.status,
          updated.ease_factor,
          updated.interval_days,
          updated.repetitions,
          updated.next_review_at,
          updated.last_reviewed_at ?? null,
        ]
      );
    },
    [db, word.id]
  );

  const handleGrade = useCallback(
    (g: Grade) => {
      setGrade(g);
      const result = judgeWriting({ drawnLength, medianLength, grade: g });
      setJudgment(result);
      setPhase("judged");
      if (result.passed) {
        setShowHanzi(false);
        saveWritingProgress(g);
      } else {
        setShowHanzi(true);
      }
    },
    [drawnLength, medianLength, saveWritingProgress]
  );

  const handleRetry = useCallback(() => {
    setAttemptCount((c) => c + 1);
    setDrawnPoints([]);
    setDrawnLength(0);
    setDeviationPct(0);
    setGrade(null);
    setJudgment(null);
    setShowHanzi(false);
    setAnimProgress(0);
    if (animationEnabled) {
      setPhase("animating");
    } else {
      setPhase("drawing");
    }
  }, [animationEnabled]);

  const renderPrompt = () => (
    <View style={styles.promptCard}>
      <Text style={styles.promptPinyin}>{word.pinyin}</Text>
      <Text style={styles.promptMeaning}>
        {parseDefinitions(word.definitions)}
      </Text>
      <Text style={styles.promptHanziPlaceholder}>{targetHanzi}</Text>
      <View style={styles.bandInfo}>
        <Text style={styles.bandText}>
          Band {band} — {bandCharacters.length} characters
        </Text>
      </View>
    </View>
  );

  const renderAnimation = () => (
    <View style={styles.canvasWrapper}>
      <Pressable style={styles.skipBtn} onPress={handleSkipAnimation}>
        <Text style={styles.skipText}>Skip animation</Text>
      </Pressable>
      <DrawingCanvas
        medianPathD={MEDIAN_PATH_D}
        medianLength={medianLength}
        animProgress={animProgress}
        drawnPoints={drawnPoints}
        drawnLength={drawnLength}
        showHanzi={showHanzi}
        targetHanzi={targetHanzi}
      />
      <PanGestureHandler
        onGestureEvent={handlePanMove}
        onHandlerStateChange={(e) => {
          if (e.nativeEvent.state === State.BEGAN) handlePanStart();
          if (e.nativeEvent.state === State.END) handlePanEnd();
        }}
        hitSlop={20}
      >
        <View style={styles.touchArea} />
      </PanGestureHandler>
      <Text style={styles.animHint}>
        Stroke order animation (guidance only — does not save progress)
      </Text>
    </View>
  );

  const renderDrawing = () => (
    <View style={styles.canvasWrapper}>
      <DrawingCanvas
        medianPathD={MEDIAN_PATH_D}
        medianLength={medianLength}
        animProgress={100}
        drawnPoints={drawnPoints}
        drawnLength={drawnLength}
        showHanzi={showHanzi}
        targetHanzi={targetHanzi}
      />
      <PanGestureHandler
        onGestureEvent={handlePanMove}
        onHandlerStateChange={(e) => {
          if (e.nativeEvent.state === State.BEGAN) handlePanStart();
          if (e.nativeEvent.state === State.END) handlePanEnd();
        }}
        hitSlop={20}
      >
        <View style={styles.touchArea} />
      </PanGestureHandler>
      <Text style={styles.deviationText}>
        Deviation: {deviationPct.toFixed(1)}% (limit{" "}
        {WRITING_PASS_MAX_DEVIATION_PCT}%)
      </Text>
    </View>
  );

  const renderJudged = () => {
    const passed = judgment?.passed ?? false;
    return (
      <View style={styles.resultCard}>
        <Text
          style={[
            styles.resultIcon,
            passed ? styles.passIcon : styles.failIcon,
          ]}
        >
          {passed ? "✓" : "✗"}
        </Text>
        <Text style={styles.resultTitle}>
          {passed
            ? "Passed — progress saved (writing)"
            : "Failed — no progress advance"}
        </Text>
        {!passed && (
          <>
            <Text style={styles.revealHint}>Target: {targetHanzi}</Text>
            <Text style={styles.revealHint}>Stroke order shown above.</Text>
            <Text style={styles.revealHint}>{judgment?.reason ?? ""}</Text>
          </>
        )}
        <View style={styles.buttonRow}>
          {passed ? (
            <Pressable style={styles.btn} onPress={handleBack}>
              <Text style={styles.btnText}>Back to word list</Text>
            </Pressable>
          ) : (
            <>
              <Pressable
                style={[styles.btn, styles.btnOutline]}
                onPress={handleRetry}
              >
                <Text style={styles.btnText}>Try again</Text>
              </Pressable>
              <Pressable style={styles.btn} onPress={handleBack}>
                <Text style={styles.btnText}>Back to word list</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    );
  };

  const renderGrading = () => (
    <View style={styles.gradingCard}>
      <Text style={styles.gradingTitle}>Grade your attempt</Text>
      <Text style={styles.deviationText}>
        Deviation: {deviationPct.toFixed(1)}% (limit{" "}
        {WRITING_PASS_MAX_DEVIATION_PCT}%)
      </Text>
      <View style={styles.gradeRow}>
        {GRADES.map((g) => (
          <Pressable
            key={g}
            style={[styles.gradeBtn, grade === g && styles.gradeBtnActive]}
            onPress={() => handleGrade(g)}
          >
            <Text style={styles.gradeText}>{GRADE_LABELS[g]}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.gradeHint}>
        Again always fails, regardless of accuracy.
      </Text>
    </View>
  );

  let content;
  if (loading) {
    content = (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  } else if (phase === "prompt") {
    content = (
      <View style={styles.screen}>
        <Pressable style={styles.back} onPress={handleBack}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>
        {renderPrompt()}
        <View style={styles.buttonRow}>
          <Pressable style={styles.btn} onPress={handleStart}>
            <Text style={styles.btnText}>
              {animationEnabled ? "Watch stroke order" : "Start drawing"}
            </Text>
          </Pressable>
        </View>
        <Pressable
          style={styles.toggle}
          onPress={() => setAnimationEnabled(!animationEnabled)}
        >
          <Text style={styles.toggleText}>
            {animationEnabled
              ? "Hide stroke-order animation"
              : "Show stroke-order animation"}
          </Text>
        </Pressable>
        <Text style={styles.note}>
          Animation is off by default on repeat attempts and is skippable.
          Guidance only — no progress is saved until you grade.
        </Text>
      </View>
    );
  } else if (phase === "animating") {
    content = <View style={styles.screen}>{renderAnimation()}</View>;
  } else if (phase === "drawing") {
    content = (
      <View style={styles.screen}>
        <Pressable style={styles.back} onPress={handleBack}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>
        {renderDrawing()}
      </View>
    );
  } else if (phase === "grading") {
    content = <View style={styles.screen}>{renderGrading()}</View>;
  } else {
    content = <View style={styles.screen}>{renderJudged()}</View>;
  }

  return <View style={styles.container}>{content}</View>;
}

function DrawingCanvas({
  medianPathD,
  medianLength,
  animProgress,
  drawnPoints,
  drawnLength,
  showHanzi,
  targetHanzi,
}: {
  medianPathD: string;
  medianLength: number;
  animProgress: number;
  drawnPoints: Point[];
  drawnLength: number;
  showHanzi: boolean;
  targetHanzi: string;
}) {
  const dashOffset = medianLength * (1 - animProgress / 100);
  const drawnD = pointsToD(drawnPoints);
  return (
    <View style={styles.canvasContainer}>
      <Svg
        width={CANVAS_SIZE}
        height={CANVAS_SIZE}
        viewBox={`0 0 ${VIEWBOX} ${VIEWBOX}`}
      >
        <Defs>
          <G id="median">
            <Path
              d={medianPathD}
              fill="none"
              stroke="#bbb"
              strokeWidth={6}
              opacity={0.5}
            />
          </G>
        </Defs>
        {/* Static median path reference (faint) */}
        <Use href="#median" stroke="#bbb" strokeWidth={6} opacity={0.3} />
        {/* Animated stroke-order guidance */}
        <Use
          href="#median"
          fill="none"
          stroke="#0a7ea6"
          strokeWidth={4}
          strokeDasharray={`${medianLength} ${medianLength}`}
          strokeDashoffset={dashOffset}
        />
        {/* User's drawn stroke */}
        <Path d={drawnD} fill="none" stroke="#e41a1c" strokeWidth={5} />
        {drawnPoints.map((p, i) => (
          <Circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={4}
            fill="#e41a1c"
            opacity={0.7}
          />
        ))}
      </Svg>
      {showHanzi && (
        <View style={styles.revealedHanzi}>
          <Text style={styles.revealedHanziText}>{targetHanzi}</Text>
        </View>
      )}
    </View>
  );
}

function parsePathPoints(d: string): Point[] {
  const points: Point[] = [];
  const nums = d.match(/-?\d+(?:\.\d+)?/g) ?? [];
  for (let i = 0; i + 1 < nums.length; i += 2) {
    points.push({ x: Number(nums[i]), y: Number(nums[i + 1]) });
  }
  return points;
}

function pointsToD(points: Point[]): string {
  if (points.length === 0) return "";
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    d += ` L ${points[i].x} ${points[i].y}`;
  }
  return d;
}

function parseDefinitions(definitions: string): string {
  try {
    const arr = JSON.parse(definitions);
    if (Array.isArray(arr) && arr.length > 0) return String(arr[0]);
    return definitions;
  } catch {
    return definitions;
  }
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  screen: { flex: 1, paddingTop: 56, paddingHorizontal: 16 },
  back: { marginBottom: 8, alignSelf: "flex-start" },
  backText: { fontSize: 14, color: "#0a7ea6" },
  promptCard: {
    paddingVertical: 24,
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#e5e5e5",
    marginBottom: 16,
  },
  promptPinyin: { fontSize: 32, fontWeight: "700", color: "#0a7ea6" },
  promptMeaning: {
    fontSize: 16,
    color: "#666",
    marginTop: 6,
    textAlign: "center",
  },
  promptHanziPlaceholder: {
    fontSize: 56,
    marginTop: 16,
    color: "#e5e5e5",
    textAlign: "center",
  },
  bandInfo: { marginTop: 12 },
  bandText: { fontSize: 13, color: "#999" },
  buttonRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
    justifyContent: "center",
  },
  toggle: { marginTop: 10, alignSelf: "center" },
  toggleText: { fontSize: 13, color: "#666", textAlign: "center" },
  note: {
    marginTop: 10,
    fontSize: 12,
    color: "#999",
    textAlign: "center",
    paddingHorizontal: 16,
  },
  btn: {
    backgroundColor: "#0a7ea6",
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: "center",
  },
  btnOutline: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#0a7ea6",
  },
  btnText: { color: "#fff", fontWeight: "600", fontSize: 14 },
  canvasWrapper: { flex: 1, alignItems: "center", justifyContent: "center" },
  canvasContainer: {
    position: "relative",
    width: CANVAS_SIZE,
    height: CANVAS_SIZE,
  },
  touchArea: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  deviationText: {
    marginTop: 10,
    fontSize: 13,
    color: "#666",
    textAlign: "center",
  },
  skipBtn: { position: "absolute", top: 8, right: 8 },
  skipText: { fontSize: 12, color: "#0a7ea6" },
  animHint: { marginTop: 8, fontSize: 12, color: "#999", textAlign: "center" },
  gradingCard: { paddingVertical: 24, alignItems: "center" },
  gradingTitle: { fontSize: 18, fontWeight: "700", marginBottom: 8 },
  gradeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
    marginTop: 12,
  },
  gradeBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 6,
  },
  gradeBtnActive: { backgroundColor: "#0a7ea6", borderColor: "#0a7ea6" },
  gradeText: { fontSize: 14, fontWeight: "600", color: "#333" },
  gradeHint: {
    marginTop: 10,
    fontSize: 12,
    color: "#999",
    textAlign: "center",
  },
  resultCard: { paddingVertical: 24, alignItems: "center" },
  resultIcon: { fontSize: 48, marginBottom: 12 },
  passIcon: { color: "#2e7d32" },
  failIcon: { color: "#e41a1c" },
  resultTitle: { fontSize: 18, fontWeight: "700", marginBottom: 8 },
  revealHint: {
    fontSize: 14,
    color: "#666",
    marginBottom: 6,
    textAlign: "center",
  },
  revealedHanzi: {
    position: "absolute",
    alignSelf: "center",
    top: CANVAS_SIZE / 2 - 24,
  },
  revealedHanziText: { fontSize: 48, color: "#e41a1c" },
});
