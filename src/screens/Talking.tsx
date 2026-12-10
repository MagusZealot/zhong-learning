import { useState, useRef, useCallback, useEffect } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import type { Database } from "../db/sql";
import { recordGrade } from "../db/writeSrs";
import type { Word, SkillType } from "../hooks/useProgress";
import { useSpeechRecognition } from "../hooks/useSpeechRecognition";
import { judgeTalking } from "../compare/talking";

const SPEAKING: SkillType = "speaking";
const CORRECT_GRADE = "Good";
const AUTO_ADVANCE_MS = 1500;

type Status =
  "idle" | "checking" | "listening" | "correct" | "incorrect" | "error";

type Props = {
  db: Database;
  word: Word;
  onBack: () => void;
};

export function Talking({ db, word, onBack }: Props) {
  const [uiStatus, setUiStatus] = useState<Status>("idle");
  const [confidence, setConfidence] = useState(0);
  const [error, setError] = useState("");
  const autoAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  const {
    status: sttStatus,
    confidence: sttConfidence,
    error: sttError,
    start: startStt,
    stop: stopStt,
  } = useSpeechRecognition();

  const cleanupTimer = useCallback(() => {
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      cleanupTimer();
      stopStt();
    };
  }, [cleanupTimer, stopStt]);

  const writeProgress = useCallback(
    async (grade: typeof CORRECT_GRADE) => {
      const now = Date.now();
      await recordGrade(db, {
        vocabId: word.id,
        skillType: SPEAKING,
        grade,
        now,
      });
    },
    [db, word.id]
  );

  const handleJudgment = useCallback(
    async (transcript: string, conf: number) => {
      const result = judgeTalking(transcript, word.simplified, conf);
      if (result.correct) {
        setUiStatus("correct");
        await writeProgress(CORRECT_GRADE);
        autoAdvanceTimerRef.current = setTimeout(() => {
          setUiStatus("idle");
          setConfidence(0);
        }, AUTO_ADVANCE_MS);
      } else {
        setUiStatus("incorrect");
      }
    },
    [word.simplified, writeProgress]
  );

  const startListening = useCallback(() => {
    setUiStatus("checking");
    setError("");
    setConfidence(0);
    void startStt((transcript, conf) => {
      setConfidence(conf);
      void handleJudgment(transcript, conf);
    }, "zh-CN");
  }, [startStt, handleJudgment]);

  useEffect(() => {
    if (sttStatus === "error") {
      setUiStatus("error");
      setError(sttError ?? "Speech recognition failed.");
      return;
    }
    if (sttStatus === "listening") {
      setUiStatus("listening");
      setConfidence(sttConfidence);
      return;
    }
    if (sttStatus === "idle" && uiStatus === "checking") {
      // STT went idle without producing a result (e.g. denied permission)
      setUiStatus("error");
      setError("Speech recognition failed to start.");
    }
  }, [sttStatus, sttConfidence, uiStatus]);

  const revealTarget = word.simplified;

  const onPressAgain = useCallback(() => {
    cleanupTimer();
    setUiStatus("idle");
    setConfidence(0);
    setError("");
  }, [cleanupTimer]);

  if (uiStatus === "error") {
    return (
      <View style={styles.container}>
        <Text style={styles.error}>{error}</Text>
        <Pressable style={styles.back} onPress={onBack}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Pressable style={styles.back} onPress={onBack}>
        <Text style={styles.backText}>← Back</Text>
      </Pressable>

      <Text style={styles.prompt}>
        {word.simplified} <Text style={styles.pinyin}>{word.pinyin}</Text>
      </Text>

      {uiStatus === "listening" ? (
        <>
          <ActivityIndicator size="large" style={styles.spinner} />
          <Text style={styles.hint}>
            Speak the Hanzi… ({Math.round(confidence * 100)}%)
          </Text>
        </>
      ) : uiStatus === "correct" ? (
        <>
          <Text style={styles.correct}>✓ Correct</Text>
          <Text style={styles.hint}>Advancing…</Text>
        </>
      ) : uiStatus === "incorrect" ? (
        <>
          <Text style={styles.incorrect}>✗ Incorrect</Text>
          <Text style={styles.reveal}>Target: {revealTarget}</Text>
          <Pressable style={styles.tryAgain} onPress={onPressAgain}>
            <Text style={styles.tryAgainText}>Try again</Text>
          </Pressable>
        </>
      ) : (
        <>
          <Text style={styles.hint}>Getting ready…</Text>
          {uiStatus === "idle" && (
            <Pressable style={styles.startBtn} onPress={startListening}>
              <Text style={styles.startText}>Start listening</Text>
            </Pressable>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 56,
    paddingHorizontal: 24,
    justifyContent: "center",
  },
  back: { alignSelf: "flex-start", marginBottom: 16 },
  backText: { fontSize: 14, color: "#0a7ea6" },
  prompt: {
    fontSize: 40,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 8,
  },
  pinyin: { fontSize: 18, color: "#666", fontWeight: "400" },
  spinner: { marginVertical: 16, alignSelf: "center" },
  hint: { textAlign: "center", color: "#666", marginTop: 8 },
  error: { textAlign: "center", color: "#c00", marginTop: 8 },
  correct: {
    fontSize: 22,
    fontWeight: "700",
    color: "#1a7e3a",
    textAlign: "center",
    marginBottom: 4,
  },
  incorrect: {
    fontSize: 22,
    fontWeight: "700",
    color: "#c00",
    textAlign: "center",
    marginBottom: 4,
  },
  reveal: { textAlign: "center", color: "#333", marginBottom: 12 },
  tryAgain: { alignSelf: "center" },
  tryAgainText: { fontSize: 14, color: "#0a7ea6" },
  startBtn: { alignSelf: "center", marginTop: 12 },
  startText: { fontSize: 14, color: "#0a7ea6" },
});
