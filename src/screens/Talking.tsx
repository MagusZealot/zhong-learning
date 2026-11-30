import { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import type { Database } from "../db/sql";
import { query, exec } from "../db/sql";
import type { Word, SkillType } from "../hooks/useProgress";
import { newProgress, updateSrs, type SrsProgress } from "../srs";
/* eslint-disable import/no-unresolved */
import {
  ExpoSpeechRecognitionModule,
  type SpeechRecognitionEvent,
} from "expo-speech-recognition";
/* eslint-enable import/no-unresolved */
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
  const [status, setStatus] = useState<Status>("idle");
  const [confidence, setConfidence] = useState(0);
  const [error, setError] = useState("");
  const subscriptionRef = useRef<{ remove: () => void } | null>(null);
  const modelDownloadedRef = useRef(false);

  const cleanupSubscription = useCallback(() => {
    if (subscriptionRef.current) {
      subscriptionRef.current.remove();
      subscriptionRef.current = null;
    }
  }, []);

  const writeProgress = useCallback(
    async (grade: typeof CORRECT_GRADE) => {
      const now = Date.now();
      const rows = await query(
        db,
        "SELECT status, ease_factor, interval_days, repetitions, next_review_at, last_reviewed_at FROM user_progress WHERE vocab_id = ? AND skill_type = ?",
        [word.id, SPEAKING]
      );
      let progress: SrsProgress;
      if (rows.length === 0) {
        progress = newProgress(now);
      } else {
        const r = rows[0];
        progress = {
          status: String(r.status ?? "new") as SrsProgress["status"],
          ease_factor: Number(r.ease_factor ?? 2.5),
          interval_days: Number(r.interval_days ?? 0),
          repetitions: Number(r.repetitions ?? 0),
          next_review_at: Number(r.next_review_at ?? 0),
          last_reviewed_at:
            r.last_reviewed_at == null ? null : Number(r.last_reviewed_at),
        };
      }
      const updated = updateSrs(progress, grade, now);
      const params = [
        updated.status,
        updated.ease_factor,
        updated.interval_days,
        updated.repetitions,
        updated.next_review_at,
        updated.last_reviewed_at,
      ];
      if (rows.length === 0) {
        await exec(
          db,
          "INSERT INTO user_progress (vocab_id, skill_type, status, ease_factor, interval_days, repetitions, next_review_at, last_reviewed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
          [word.id, SPEAKING, ...params]
        );
      } else {
        await exec(
          db,
          "UPDATE user_progress SET status = ?, ease_factor = ?, interval_days = ?, repetitions = ?, next_review_at = ?, last_reviewed_at = ? WHERE vocab_id = ? AND skill_type = ?",
          [...params, word.id, SPEAKING]
        );
      }
    },
    [db, word.id]
  );

  const judge = useCallback(
    async (transcript: string, confidence: number) => {
      const result = judgeTalking(transcript, word.simplified, confidence);
      if (result.correct) {
        setStatus("correct");
        await writeProgress(CORRECT_GRADE);
        setTimeout(() => {
          setStatus("idle");
          setConfidence(0);
        }, AUTO_ADVANCE_MS);
      } else {
        setStatus("incorrect");
      }
    },
    [word.simplified, writeProgress]
  );

  const handleResult = useCallback(
    (event: SpeechRecognitionEvent) => {
      const result = event.results?.[0];
      if (!result) return;
      setConfidence(result.confidence ?? 0);
      if (event.isFinal) {
        void judge(result.transcript, result.confidence ?? 0);
      }
    },
    [judge]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      if (status !== "idle") return;
      setError("");
      setConfidence(0);
      setStatus("checking");

      let available = false;
      try {
        available = await ExpoSpeechRecognitionModule.isRecognitionAvailable();
      } catch {
        available = false;
      }
      if (!available) {
        if (active) {
          setStatus("error");
          setError("On-device recognition is not available on this device.");
        }
        return;
      }

      let supportsOnDevice = false;
      try {
        supportsOnDevice =
          await ExpoSpeechRecognitionModule.supportsOnDeviceRecognition();
      } catch {
        supportsOnDevice = false;
      }
      if (!supportsOnDevice) {
        if (active) {
          setStatus("error");
          setError("On-device recognition is not supported for this locale.");
        }
        return;
      }

      let permsGranted = false;
      try {
        const perms =
          await ExpoSpeechRecognitionModule.requestMicrophonePermissionsAsync();
        permsGranted = perms.granted === true;
      } catch {
        permsGranted = false;
      }
      if (!permsGranted) {
        if (active) {
          setStatus("error");
          setError("Microphone permission is required for Talking mode.");
        }
        return;
      }

      if (!modelDownloadedRef.current) {
        try {
          await ExpoSpeechRecognitionModule.androidTriggerOfflineModelDownload({
            locale: "zh-CN",
          });
          modelDownloadedRef.current = true;
        } catch {
          // One-time offline model download; non-fatal if unsupported (pre-Android 13).
        }
      }

      try {
        await ExpoSpeechRecognitionModule.start({
          lang: "zh-CN",
          requiresOnDeviceRecognition: true,
          interimResults: true,
          iosTaskHint: "confirmation",
          androidIntentOptions: { EXTRA_LANGUAGE_MODEL: "web_search" },
          contextualStrings: [word.simplified],
        });
        if (!active) return;
        const sub = ExpoSpeechRecognitionModule.addListener(
          "result",
          handleResult
        );
        subscriptionRef.current = sub;
        setStatus("listening");
      } catch (err: unknown) {
        if (active) {
          setStatus("error");
          setError(
            err instanceof Error ? err.message : "Failed to start recognition."
          );
        }
      }
    })();
    return () => {
      active = false;
      cleanupSubscription();
    };
  }, [status, word.id, word.simplified, handleResult, cleanupSubscription]);

  const revealTarget = word.simplified;

  const onPressAgain = useCallback(() => {
    setStatus("idle");
    setConfidence(0);
  }, []);

  if (status === "error") {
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

      {status === "listening" ? (
        <>
          <ActivityIndicator size="large" style={styles.spinner} />
          <Text style={styles.hint}>
            Speak the Hanzi… ({Math.round(confidence * 100)}%)
          </Text>
        </>
      ) : status === "correct" ? (
        <>
          <Text style={styles.correct}>✓ Correct</Text>
          <Text style={styles.hint}>Advancing…</Text>
        </>
      ) : status === "incorrect" ? (
        <>
          <Text style={styles.incorrect}>✗ Incorrect</Text>
          <Text style={styles.reveal}>Target: {revealTarget}</Text>
          <Pressable style={styles.tryAgain} onPress={onPressAgain}>
            <Text style={styles.tryAgainText}>Try again</Text>
          </Pressable>
        </>
      ) : (
        <Text style={styles.hint}>Getting ready…</Text>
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
});
