import { useCallback, useEffect, useRef, useState } from "react";
import HanziWriter from "hanzi-writer";
import type { WordEntry } from "./types";
import {
  applyGrade,
  initialEntry,
  isDue,
  readProgress,
  type Grade,
  writeProgress,
} from "./srs";

export default function Writing() {
  const [level, setLevel] = useState<number | null>(null);
  const [words, setWords] = useState<WordEntry[]>([]);
  const [index, setIndex] = useState(0);
  const [stage, setStage] = useState<"prompt" | "quiz" | "result">("prompt");
  const [reviewing, setReviewing] = useState(false);
  const [done, setDone] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [passed, setPassed] = useState(false);
  const [writerReady, setWriterReady] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const writerRef = useRef<ReturnType<typeof HanziWriter.create> | null>(null);

  const current = words[index];

  useEffect(() => {
    if (stage === "quiz" && current && containerRef.current) {
      writerRef.current = HanziWriter.create(containerRef.current, current.hanzi, {
        leniency: 0.7,
        showHintAfterMisses: 3,
        highlightOnComplete: true,
      });
      writerRef.current
        .quiz({
          onComplete: (summary) => {
            setMistakes(summary.totalMistakes);
            setPassed(summary.totalMistakes === 0);
            setStage("result");
          },
        })
        .catch(() => {
          // quiz cancelled or errored
        });
      setWriterReady(true);
    }
    return () => {
      if (writerRef.current) {
        writerRef.current.cancelQuiz();
        writerRef.current = null;
      }
      setWriterReady(false);
    };
  }, [stage, current]);

  const loadWords = useCallback(async (lvl: number) => {
    const res = await fetch("/zhong-learning/data/hsk.json");
    const data = (await res.json()) as WordEntry[];
    setWords(data.filter((w) => w.level === lvl));
    setIndex(0);
    setStage("prompt");
    setReviewing(false);
    setDone(false);
  }, []);

  const startQuiz = useCallback(() => {
    if (!current) return;
    setStage("quiz");
  }, [current]);

  const handleGrade = useCallback(
    (grade: Grade) => {
      if (!current) return;
      const existing = readProgress(current.wordId, "writing");
      const entry = existing
        ? applyGrade(existing, grade)
        : applyGrade(initialEntry(current.wordId, "writing"), grade);
      writeProgress(entry);
      if (index >= words.length - 1) {
        setDone(true);
        setReviewing(false);
        return;
      }
      setIndex((i) => i + 1);
      setStage("prompt");
    },
    [current, words.length, index]
  );

  const startReview = useCallback(() => {
    const due = words.filter((w) => isDue(readProgress(w.wordId, "writing")));
    setWords(due);
    setIndex(0);
    setStage("prompt");
    setReviewing(true);
    setDone(due.length === 0);
  }, [words]);

  const levels = [1, 2, 3, 4, 5, 6, 7];

  if (!reviewing) {
    return (
      <div style={{ padding: 24, fontFamily: "system-ui, sans-serif" }}>
        <h1>Writing — Stroke Order Quiz</h1>
        <p>Select an HSK level to practice writing characters.</p>
        <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
          {levels.map((l) => (
            <button
              key={l}
              onClick={() => {
                setLevel(l);
                loadWords(l);
              }}
              disabled={level === l}
              style={{
                padding: "8px 12px",
                fontSize: 14,
                cursor: "pointer",
                border: "1px solid #ccc",
                background: level === l ? "#0f62fe" : "#fff",
                color: level === l ? "#fff" : "#000",
                borderRadius: 6,
              }}
            >
              HSK {l}
            </button>
          ))}
        </div>
        {level !== null && (
          <button
            onClick={startReview}
            style={{ padding: "10px 16px", fontSize: 15, cursor: "pointer" }}
          >
            Start review
          </button>
        )}
      </div>
    );
  }

  if (done) {
    return (
      <div style={{ padding: 24, fontFamily: "system-ui, sans-serif" }}>
        <h1>Writing — Review Complete</h1>
        <p>All due cards for HSK {level} are reviewed.</p>
        <button
          onClick={() => {
            setReviewing(false);
            setDone(false);
          }}
          style={{ padding: "10px 16px", fontSize: 15, cursor: "pointer" }}
        >
          Back to level select
        </button>
      </div>
    );
  }

  return (
    <div style={{ padding: 24, fontFamily: "system-ui, sans-serif" }}>
      <h1>Writing — HSK {level}</h1>
      <p style={{ marginBottom: 20, color: "#555" }}>
        Card {index + 1} of {words.length}
      </p>

      {stage === "prompt" && (
        <>
          <div style={{ fontSize: 20, color: "#555", marginBottom: 8 }}>
            Write the character for:
          </div>
          <div style={{ fontSize: 32, fontWeight: "600", marginBottom: 8 }}>
            {current?.pinyin}
          </div>
          <div style={{ fontSize: 18, marginBottom: 20, color: "#333" }}>
            {current?.english}
          </div>
          <button
            onClick={startQuiz}
            style={{ padding: "10px 16px", fontSize: 15, cursor: "pointer" }}
          >
            Start writing quiz
          </button>
        </>
      )}

      {stage === "quiz" && current && writerReady && (
        <>
          <div style={{ fontSize: 16, color: "#555", marginBottom: 8 }}>
            Draw the stroke order for <b>{current.hanzi}</b>
          </div>
          <div
            ref={containerRef}
            style={{
              width: 300,
              height: 300,
              border: "1px solid #ddd",
              borderRadius: 12,
              background: "#fff",
            }}
          />
          <button
            onClick={() => {
              if (writerRef.current) writerRef.current.cancelQuiz();
              setStage("prompt");
            }}
            style={{ marginTop: 12, padding: "8px 14px", fontSize: 14, cursor: "pointer" }}
          >
            Cancel
          </button>
        </>
      )}

      {stage === "result" && current && (
        <>
          <div style={{ fontSize: 20, marginBottom: 8 }}>
            Character: {current.hanzi}
          </div>
          <div style={{ fontSize: 18, marginBottom: 16, color: "#333" }}>
            {current.pinyin} — {current.english}
          </div>
          <div
            style={{
              marginBottom: 20,
              padding: 12,
              borderRadius: 8,
              background: passed ? "#e6f4ea" : "#fdecea",
              color: passed ? "#1e7e34" : "#c4183a",
            }}
          >
            {passed ? "Passed — no mistakes" : `Mistakes: ${mistakes}`}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={() => handleGrade("again")}
              style={{ flex: 1, padding: 10, fontSize: 14, cursor: "pointer", background: "#ff4d4f", color: "#fff", border: "none", borderRadius: 6 }}
            >
              Again
            </button>
            <button
              onClick={() => handleGrade("hard")}
              style={{ flex: 1, padding: 10, fontSize: 14, cursor: "pointer", background: "#faad14", color: "#000", border: "none", borderRadius: 6 }}
            >
              Hard
            </button>
            <button
              onClick={() => handleGrade("good")}
              style={{ flex: 1, padding: 10, fontSize: 14, cursor: "pointer", background: "#52c41a", color: "#fff", border: "none", borderRadius: 6 }}
            >
              Good
            </button>
            <button
              onClick={() => handleGrade("easy")}
              style={{ flex: 1, padding: 10, fontSize: 14, cursor: "pointer", background: "#1890ff", color: "#fff", border: "none", borderRadius: 6 }}
            >
              Easy
            </button>
          </div>
        </>
      )}
    </div>
  );
}
