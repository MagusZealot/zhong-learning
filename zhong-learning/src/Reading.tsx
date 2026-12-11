import { useCallback, useEffect, useState } from "react";
import type { WordEntry } from "./types";
import {
  applyGrade,
  initialEntry,
  isDue,
  readProgress,
  type Grade,
  writeProgress,
} from "./srs";

function speak(hanzi: string): void {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(hanzi);
  utterance.lang = "zh-CN";
  utterance.rate = 0.9;
  window.speechSynthesis.speak(utterance);
}

export default function Reading() {
  const [level, setLevel] = useState<number | null>(null);
  const [words, setWords] = useState<WordEntry[]>([]);
  const [reviewWords, setReviewWords] = useState<WordEntry[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const loadWords = useCallback(async (lvl: number) => {
    const res = await fetch("/zhong-learning/data/hsk.json");
    const data = (await res.json()) as WordEntry[];
    setWords(data.filter((w) => w.level === lvl));
    setReviewWords([]);
    setIndex(0);
    setFlipped(false);
    setReviewing(false);
    setDone(false);
  }, []);

  const current = reviewWords[index];

  const handleGrade = useCallback(
    (grade: Grade) => {
      if (!current) return;
      const existing = readProgress(current.wordId, "reading");
      const entry = existing ? applyGrade(existing, grade) : applyGrade(initialEntry(current.wordId, "reading"), grade);
      writeProgress(entry);
      setFlipped(false);
      if (index >= reviewWords.length - 1) {
        setDone(true);
        setReviewing(false);
        return;
      }
      setIndex((i) => i + 1);
    },
    [current, reviewWords.length, index]
  );

  const startReview = useCallback(() => {
    const due = words.filter((w) => isDue(readProgress(w.wordId, "reading")));
    setReviewWords(due);
    setIndex(0);
    setFlipped(false);
    setReviewing(true);
    setDone(due.length === 0);
  }, [words]);

  const levels = [1, 2, 3, 4, 5, 6, 7];

  if (done) {
    return (
      <div style={{ padding: 24, fontFamily: "system-ui, sans-serif" }}>
        <h1>Reading — Review Complete</h1>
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

  if (!reviewing) {
    return (
      <div style={{ padding: 24, fontFamily: "system-ui, sans-serif" }}>
        <h1>Reading — HSK Flashcards</h1>
        <p>Select an HSK level to start the review loop.</p>
        <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
          {levels.map((l) => (
            <button
              key={l}
              onClick={() => {
                setLevel(l);
                loadWords(l);
              }}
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
          <button onClick={startReview} style={{ padding: "10px 16px", fontSize: 15, cursor: "pointer" }}>
            Start review
          </button>
        )}
      </div>
    );
  }

  return (
    <div style={{ padding: 24, fontFamily: "system-ui, sans-serif" }}>
      <h1>Reading — HSK {level}</h1>
      <p style={{ marginBottom: 20, color: "#555" }}>
        Card {index + 1} of {reviewWords.length}
      </p>
      <div
        style={{
          width: 300,
          height: 200,
          border: "1px solid #ddd",
          borderRadius: 12,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 72,
          cursor: "pointer",
          userSelect: "none",
          background: "#fff",
          transition: "transform 0.2s",
        }}
        onClick={() => {
          setFlipped(!flipped);
          if (!flipped) speak(current?.hanzi ?? "");
        }}
      >
        {flipped ? "" : current?.hanzi ?? ""}
      </div>
      {flipped && (
        <div style={{ marginTop: 16, lineHeight: 1.6 }}>
          <div style={{ fontSize: 24, fontWeight: "600", marginBottom: 4 }}>{current?.pinyin}</div>
          <div style={{ fontSize: 18, marginBottom: 8, color: "#333" }}>{current?.english}</div>
          <div style={{ fontSize: 15, color: "#666" }}>{current?.example_sentence}</div>
        </div>
      )}
      <div style={{ marginTop: 24, display: "flex", gap: 8 }}>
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
    </div>
  );
}
