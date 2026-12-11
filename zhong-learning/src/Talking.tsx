import { useCallback, useEffect, useRef, useState } from "react";
import type { ProgressEntry, WordEntry } from "./types";
import {
  applyGrade,
  initialEntry,
  isDue,
  isValidProgressEntry,
  readProgress,
  type Grade,
  writeProgress,
} from "./srs";

const STORAGE_PREFIX = "zhong_progress|";

function allProgress(): Record<string, ProgressEntry> {
  if (typeof localStorage === "undefined") return {};
  const out: Record<string, ProgressEntry> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key || !key.startsWith(STORAGE_PREFIX)) continue;
    try {
      out[key] = JSON.parse(localStorage.getItem(key)!) as ProgressEntry;
    } catch {
      // ignore malformed entries
    }
  }
  return out;
}

function normalizeHanzi(text: string): string {
  return text.trim().replace(/\s+/g, "");
}

interface SpeechRecognitionAlternative {
  transcript: string;
}

interface SpeechRecognitionResult {
  0: SpeechRecognitionAlternative;
  length: number;
}

interface SpeechRecognitionResultList {
  0: SpeechRecognitionResult;
  length: number;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  abort(): void;
  onresult: ((event: { results: SpeechRecognitionResultList }) => void) | null;
  onend: (() => void) | null;
}

interface SpeechRecognitionCtorLike {
  new (): SpeechRecognitionLike;
  prototype: SpeechRecognitionLike;
}

const SpeechRecognitionCtor =
  typeof window !== "undefined"
    ? ((window as unknown as { SpeechRecognition?: SpeechRecognitionCtorLike; webkitSpeechRecognition?: SpeechRecognitionCtorLike }).SpeechRecognition ||
        (window as unknown as { SpeechRecognition?: SpeechRecognitionCtorLike; webkitSpeechRecognition?: SpeechRecognitionCtorLike }).webkitSpeechRecognition)
    : null;

export default function Talking() {
  const [level, setLevel] = useState<number | null>(null);
  const [words, setWords] = useState<WordEntry[]>([]);
  const [index, setIndex] = useState(0);
  const [reviewing, setReviewing] = useState(false);
  const [done, setDone] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [verdict, setVerdict] = useState<"correct" | "incorrect" | null>(null);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [fallbackText, setFallbackText] = useState("");

  const currentRef = useRef<WordEntry | null>(null);
  const indexRef = useRef(0);
  const transcriptRef = useRef("");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    currentRef.current = words[index] ?? null;
    indexRef.current = index;
    transcriptRef.current = transcript;
  });

  const loadWords = useCallback(async (lvl: number) => {
    const res = await fetch("/zhong-learning/data/hsk.json");
    const data = (await res.json()) as WordEntry[];
    setWords(data.filter((w) => w.level === lvl));
    setIndex(0);
    setReviewing(false);
    setDone(false);
    setTranscript("");
    setVerdict(null);
    setFallbackText("");
  }, []);

  const gradeCurrent = useCallback(() => {
    const current = currentRef.current;
    if (!current) return;
    const spoken = normalizeHanzi(transcriptRef.current);
    const target = normalizeHanzi(current.hanzi);
    const correct = spoken === target && spoken.length > 0;
    setVerdict(correct ? "correct" : "incorrect");
    const grade: Grade = correct ? "good" : "again";
    const existing = readProgress(current.wordId, "speaking");
    const entry = existing
      ? applyGrade(existing, grade)
      : applyGrade(initialEntry(current.wordId, "speaking"), grade);
    writeProgress(entry);
    setListening(false);
  }, []);

  const startListening = useCallback(() => {
    if (!recognitionRef.current) return;
    setTranscript("");
    setVerdict(null);
    setListening(true);
    try {
      recognitionRef.current.start();
    } catch {
      setListening(false);
    }
  }, []);

  useEffect(() => {
    const supported = !!SpeechRecognitionCtor;
    setSupported(supported);
    if (!supported) return;
    const rec = new SpeechRecognitionCtor();
    rec.lang = "zh-CN";
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (event) => {
      setTranscript(event.results[0][0].transcript);
    };
    rec.onend = () => {
      setListening(false);
      gradeCurrent();
    };
    recognitionRef.current = rec;
    return () => {
      try {
        rec.abort();
      } catch {
        // ignore
      }
    };
  }, [gradeCurrent]);

  const startReview = useCallback(() => {
    const due = words.filter((w) => isDue(readProgress(w.wordId, "speaking")));
    setWords(due);
    setIndex(0);
    setReviewing(true);
    setDone(due.length === 0);
    setTranscript("");
    setVerdict(null);
    setFallbackText("");
  }, [words]);

  const handleFallbackSubmit = useCallback(() => {
    const current = currentRef.current;
    if (!current) return;
    const spoken = normalizeHanzi(fallbackText);
    const target = normalizeHanzi(current.hanzi);
    const correct = spoken === target && spoken.length > 0;
    setVerdict(correct ? "correct" : "incorrect");
    const grade: Grade = correct ? "good" : "again";
    const existing = readProgress(current.wordId, "speaking");
    const entry = existing
      ? applyGrade(existing, grade)
      : applyGrade(initialEntry(current.wordId, "speaking"), grade);
    writeProgress(entry);
  }, [fallbackText]);

  const advanceCard = useCallback(() => {
    const i = indexRef.current;
    if (i >= words.length - 1) {
      setDone(true);
      setReviewing(false);
      setListening(false);
      setTranscript("");
      setVerdict(null);
      setFallbackText("");
      return;
    }
    setIndex(i + 1);
    setTranscript("");
    setVerdict(null);
    setFallbackText("");
  }, [words.length]);

  const levels = [1, 2, 3, 4, 5, 6, 7];

  const handleExport = useCallback(() => {
    const progress = allProgress();
    const payload = {
      version: 1,
      exportedAt: Date.now(),
      progress,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `zhong-progress-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, []);

  const handleImport = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const payload = JSON.parse(e.target!.result as string) as {
            version: number;
            progress: Record<string, ProgressEntry>;
          };
          if (payload.version !== 1) {
            alert("Unsupported export version");
            return;
          }
          const progress = allProgress();
          const valid: Record<string, ProgressEntry> = {};
          for (const [key, value] of Object.entries(payload.progress)) {
            if (isValidProgressEntry(value)) {
              valid[key] = value;
            }
          }
          const merged = { ...progress, ...valid };
          for (const [key, value] of Object.entries(merged)) {
            localStorage.setItem(key, JSON.stringify(value));
          }
          alert(`Imported ${Object.keys(valid).length} entries`);
        } catch {
          alert("Failed to import progress file");
        }
      };
      reader.readAsText(file);
    },
    []
  );

  if (!reviewing) {
    return (
      <div style={{ padding: 24, fontFamily: "system-ui, sans-serif" }}>
        <h1>Talking — Speech Recognition</h1>
        <p>
          Speak the Hanzi after the prompt.{" "}
          {supported === null ? "checking support…" : supported ? "" : "(Speech recognition not supported — text fallback shown.)"}
        </p>
        <div style={{ marginBottom: 16, padding: 12, borderRadius: 8, background: "#f5f5f5" }}>
          <h3 style={{ margin: "0 0 8px 0", fontSize: 14 }}>Progress backup</h3>
          <button
            onClick={handleExport}
            style={{ marginRight: 8, padding: "6px 12px", fontSize: 13, cursor: "pointer" }}
          >
            Export progress
          </button>
          <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
            Import progress
            <input
              type="file"
              accept=".json"
              onChange={handleImport}
              style={{ cursor: "pointer" }}
            />
          </label>
        </div>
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
        <h1>Talking — Review Complete</h1>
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

  const current = words[index];

  return (
    <div style={{ padding: 24, fontFamily: "system-ui, sans-serif" }}>
      <h1>Talking — HSK {level}</h1>
      <p style={{ marginBottom: 20, color: "#555" }}>
        Card {index + 1} of {words.length}
      </p>
      <div style={{ fontSize: 36, fontWeight: "600", marginBottom: 8 }}>
        {current?.hanzi}
      </div>
      <div style={{ fontSize: 20, color: "#555", marginBottom: 16 }}>{current?.pinyin}</div>

      {supported ? (
        <>
          <button
            onClick={startListening}
            disabled={listening}
            style={{
              padding: "10px 16px",
              fontSize: 15,
              cursor: listening ? "default" : "pointer",
              background: listening ? "#999" : "#0f62fe",
              color: "#fff",
              border: "none",
              borderRadius: 6,
            }}
          >
            {listening ? "Listening…" : "Speak now"}
          </button>
          {verdict === null && listening && (
            <div style={{ marginTop: 8, color: "#666", fontSize: 14 }}>
              Say "{current?.hanzi}"
            </div>
          )}
          {verdict === "correct" && (
            <div style={{ marginTop: 10, color: "#1e7e34", fontWeight: "600" }}>
              Correct — "{current?.hanzi}"
            </div>
          )}
          {verdict === "incorrect" && transcript && (
            <div style={{ marginTop: 10, color: "#c4183a", fontWeight: "600" }}>
              Heard "{transcript}" — expected "{current?.hanzi}"
            </div>
          )}
          {verdict !== null && (
            <button
              onClick={advanceCard}
              style={{ marginTop: 10, padding: "8px 14px", fontSize: 14, cursor: "pointer" }}
            >
              Next card
            </button>
          )}
        </>
      ) : (
        <>
          <p style={{ color: "#666", marginBottom: 10 }}>
            Speech recognition not available on this browser. Type the Hanzi instead.
          </p>
          <input
            value={fallbackText}
            onChange={(e) => setFallbackText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleFallbackSubmit()}
            style={{
              fontSize: 32,
              padding: 8,
              width: 200,
              border: "1px solid #ccc",
              borderRadius: 6,
              textTransform: "uppercase",
            }}
          />
          <button
            onClick={handleFallbackSubmit}
            style={{ marginLeft: 8, padding: "10px 16px", fontSize: 14, cursor: "pointer" }}
          >
            Submit
          </button>
          {verdict === "correct" && (
            <div style={{ marginTop: 10, color: "#1e7e34", fontWeight: "600" }}>
              Correct — "{current?.hanzi}"
            </div>
          )}
          {verdict === "incorrect" && fallbackText && (
            <div style={{ marginTop: 10, color: "#c4183a", fontWeight: "600" }}>
              Expected "{current?.hanzi}"
            </div>
          )}
          {verdict !== null && (
            <button
              onClick={advanceCard}
              style={{ marginTop: 10, padding: "8px 14px", fontSize: 14, cursor: "pointer" }}
            >
              Next card
            </button>
          )}
        </>
      )}
    </div>
  );
}
