import { useState, useEffect, useCallback, useRef } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import type { Database } from "../db/sql";
import { query, exec } from "../db/sql";
import {
  updateSrs,
  newProgress,
  DEFAULT_PROGRESS,
  type SrsProgress,
  type Grade,
} from "../srs";
import { speak, getAvailableVoicesAsync } from "expo-speech";
import type { Voice } from "expo-speech";
import type { Word } from "../hooks/useProgress";

const AUTO_REVEAL_DELAY_MS = 8000;
const REVEAL_PAUSE_MS = 1500;

const GRADES: Grade[] = ["Again", "Hard", "Good", "Easy"];

type Props = {
  db: Database;
  word: Word;
  onBack: () => void;
};

export function Reading({ db, word, onBack }: Props) {
  const [revealed, setRevealed] = useState(false);
  const [graded, setGraded] = useState(false);
  const [grade, setGrade] = useState<Grade | null>(null);
  const [autoRevealEnabled, setAutoRevealEnabled] = useState(false);
  const autoRevealTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearAutoReveal = useCallback(() => {
    if (autoRevealTimer.current) {
      clearTimeout(autoRevealTimer.current);
      autoRevealTimer.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearAutoReveal();
      if (advanceTimer.current) {
        clearTimeout(advanceTimer.current);
        advanceTimer.current = null;
      }
    };
  }, [clearAutoReveal]);

  useEffect(() => {
    if (!autoRevealEnabled || revealed || graded) {
      return;
    }
    clearAutoReveal();
    autoRevealTimer.current = setTimeout(() => {
      setRevealed(true);
    }, AUTO_REVEAL_DELAY_MS);
  }, [autoRevealEnabled, revealed, graded, clearAutoReveal]);

  const speakWord = useCallback(async () => {
    try {
      const voices = await getAvailableVoicesAsync();
      const zhVoice = voices.find((v: Voice) =>
        String(v.language ?? "").startsWith("zh")
      );
      await speak(word.simplified, { voice: zhVoice, language: "zh-CN" });
    } catch {
      // Audio unavailable on this build; silently no-op.
    }
  }, [word.simplified]);

  const handleReveal = useCallback(() => {
    clearAutoReveal();
    setRevealed(true);
  }, [clearAutoReveal]);

  const handleGrade = useCallback(
    async (g: Grade) => {
      if (graded) {
        return;
      }
      clearAutoReveal();
      if (advanceTimer.current) {
        clearTimeout(advanceTimer.current);
        advanceTimer.current = null;
      }
      setGraded(true);
      setGrade(g);

      const now = Date.now();
      const rows = await query(
        db,
        `SELECT status, ease_factor, interval_days, repetitions, next_review_at, last_reviewed_at
         FROM user_progress
         WHERE vocab_id = ? AND skill_type = 'reading'`,
        [word.id]
      );
      const row = rows[0];
      const prev: SrsProgress = row
        ? {
            status: String(row.status ?? "new") as SrsProgress["status"],
            ease_factor: Number(
              row.ease_factor ?? DEFAULT_PROGRESS.ease_factor
            ),
            interval_days: Number(
              row.interval_days ?? DEFAULT_PROGRESS.interval_days
            ),
            repetitions: Number(
              row.repetitions ?? DEFAULT_PROGRESS.repetitions
            ),
            next_review_at: Number(row.next_review_at ?? now),
            last_reviewed_at:
              row.last_reviewed_at == null
                ? null
                : Number(row.last_reviewed_at),
          }
        : newProgress(now);
      const updated = updateSrs(prev, g, now);

      await exec(
        db,
        `INSERT INTO user_progress (vocab_id, skill_type, status, ease_factor, interval_days, repetitions, next_review_at, last_reviewed_at)
         VALUES (?, 'reading', ?, ?, ?, ?, ?, ?)
         ON CONFLICT(vocab_id, skill_type) DO UPDATE SET
           status = excluded.status,
           ease_factor = excluded.ease_factor,
           interval_days = excluded.interval_days,
           repetitions = excluded.repetitions,
           next_review_at = excluded.next_review_at,
           last_reviewed_at = excluded.last_reviewed_at`,
        [
          word.id,
          updated.status,
          updated.ease_factor,
          updated.interval_days,
          updated.repetitions,
          updated.next_review_at,
          updated.last_reviewed_at,
        ]
      );
    },
    [db, word.id, graded, clearAutoReveal]
  );

  const handleNext = useCallback(() => {
    setRevealed(false);
    setGraded(false);
    setGrade(null);
  }, []);

  useEffect(() => {
    if (!graded) {
      return;
    }
    advanceTimer.current = setTimeout(() => {
      setRevealed(false);
      setGraded(false);
      setGrade(null);
    }, REVEAL_PAUSE_MS);
    return () => {
      if (advanceTimer.current) {
        clearTimeout(advanceTimer.current);
        advanceTimer.current = null;
      }
    };
  }, [graded]);

  return (
    <View style={styles.container}>
      <Pressable style={styles.back} onPress={onBack}>
        <Text style={styles.backText}>← Back</Text>
      </Pressable>

      <Text style={styles.context}>
        Band {word.hsk3_level} · {word.part_of_speech}
      </Text>

      <Text style={styles.hanzi}>{word.simplified}</Text>

      <View style={styles.controls}>
        <Pressable style={styles.speaker} onPress={speakWord}>
          <Text style={styles.speakerText}>Speak</Text>
        </Pressable>
        <Pressable
          style={styles.toggle}
          onPress={() => setAutoRevealEnabled(!autoRevealEnabled)}
        >
          <Text style={styles.toggleText}>
            Auto-reveal 8s: {autoRevealEnabled ? "on" : "off"}
          </Text>
        </Pressable>
      </View>

      {revealed ? (
        <View style={styles.reveal}>
          <Text style={styles.label}>Pinyin</Text>
          <Text style={styles.pinyin}>{word.pinyin}</Text>
          <Text style={styles.label}>Meaning</Text>
          <Text>{word.definitions}</Text>
          {word.example_cn ? (
            <>
              <Text style={styles.label}>Example</Text>
              <Text style={styles.exampleCn}>{word.example_cn}</Text>
              <Text style={styles.examplePinyin}>{word.example_pinyin}</Text>
              <Text style={styles.exampleEn}>{word.example_en}</Text>
            </>
          ) : null}
        </View>
      ) : (
        <Pressable style={styles.revealBtn} onPress={handleReveal}>
          <Text style={styles.revealText}>Reveal</Text>
        </Pressable>
      )}

      {revealed && !graded ? (
        <View style={styles.gradeRow}>
          {GRADES.map((g) => (
            <Pressable
              key={g}
              style={styles.gradeBtn}
              onPress={() => handleGrade(g)}
            >
              <Text style={styles.gradeText}>{g}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {graded ? (
        <View style={styles.done}>
          <Text style={styles.result}>Graded: {grade}</Text>
          <Pressable style={styles.nextBtn} onPress={handleNext}>
            <Text style={styles.nextText}>Next</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 56, paddingHorizontal: 16 },
  back: { marginBottom: 16, alignSelf: "flex-start" },
  backText: { fontSize: 14, color: "#0a7ea6" },
  context: {
    fontSize: 13,
    color: "#666",
    marginBottom: 8,
  },
  hanzi: {
    fontSize: 56,
    fontWeight: "700",
    textAlign: "center",
    marginVertical: 40,
  },
  controls: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 24,
    alignItems: "center",
  },
  speaker: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "#0a7ea6",
    borderRadius: 6,
  },
  speakerText: { fontSize: 13, color: "#0a7ea6" },
  toggle: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 6,
  },
  toggleText: { fontSize: 12, color: "#333" },
  revealBtn: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderColor: "#0a7ea6",
    borderRadius: 8,
    alignSelf: "center",
  },
  revealText: { fontSize: 16, color: "#0a7ea6", fontWeight: "600" },
  reveal: { marginBottom: 20 },
  label: { fontSize: 12, color: "#666", marginTop: 10 },
  pinyin: {
    fontSize: 20,
    fontWeight: "600",
    color: "#0a7ea6",
    marginBottom: 6,
  },
  exampleCn: { fontSize: 16, marginBottom: 2 },
  examplePinyin: { fontSize: 14, color: "#0a7ea6", marginBottom: 2 },
  exampleEn: { fontSize: 14, color: "#666", marginBottom: 8 },
  gradeRow: {
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    marginBottom: 16,
  },
  gradeBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: "#0a7ea6",
    borderRadius: 6,
  },
  gradeText: { fontSize: 14, color: "#0a7ea6", fontWeight: "600" },
  done: { alignItems: "center", marginTop: 20 },
  result: { fontSize: 16, fontWeight: "600", color: "#333", marginBottom: 12 },
  nextBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: "#0a7ea6",
    borderRadius: 6,
  },
  nextText: { fontSize: 15, color: "#0a7ea6", fontWeight: "600" },
});
