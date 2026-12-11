import { useState } from "react";
import Reading from "./Reading";
import Writing from "./Writing";
import Talking from "./Talking";

type Mode = "reading" | "writing" | "talking";

const MODES: { key: Mode; label: string }[] = [
  { key: "reading", label: "Reading" },
  { key: "writing", label: "Writing" },
  { key: "talking", label: "Talking" },
];

export default function App() {
  const [mode, setMode] = useState<Mode>("reading");

  return (
    <div style={{ padding: 24, fontFamily: "system-ui, sans-serif" }}>
      <h1>Zhong Learning</h1>
      <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
        {MODES.map((m) => (
          <button
            key={m.key}
            onClick={() => setMode(m.key)}
            style={{
              padding: "8px 14px",
              fontSize: 14,
              cursor: "pointer",
              border: "1px solid #ccc",
              background: mode === m.key ? "#0f62fe" : "#fff",
              color: mode === m.key ? "#fff" : "#000",
              borderRadius: 6,
            }}
          >
            {m.label}
          </button>
        ))}
      </div>
      {mode === "reading" && <Reading />}
      {mode === "writing" && <Writing />}
      {mode === "talking" && <Talking />}
    </div>
  );
}
