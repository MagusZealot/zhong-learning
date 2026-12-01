import { useState, useCallback, useRef, useEffect } from "react";

export type SpeechRecognitionStatus =
  "idle" | "checking" | "listening" | "correct" | "incorrect" | "error";

export interface UseSpeechRecognitionReturn {
  status: SpeechRecognitionStatus;
  confidence: number;
  error: string | null;
  start: (
    onResult: (transcript: string, confidence: number) => void,
    lang: string
  ) => Promise<void>;
  stop: () => void;
}

export function useSpeechRecognition(): UseSpeechRecognitionReturn {
  const [status, setStatus] = useState<SpeechRecognitionStatus>("idle");
  const [confidence, setConfidence] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);
  const activeRef = useRef(true);

  const SpeechRecognitionCtor =
    (typeof window !== "undefined" &&
      ((window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition)) ||
    null;

  const isAvailable = !!SpeechRecognitionCtor;

  useEffect(() => {
    return () => {
      activeRef.current = false;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
        recognitionRef.current = null;
      }
    };
  }, []);

  const stop = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
    setStatus("idle");
    setConfidence(0);
    setError(null);
  }, []);

  const start = useCallback(
    async (
      onResult: (transcript: string, confidence: number) => void,
      lang: string
    ) => {
      if (!activeRef.current) return;
      if (!SpeechRecognitionCtor) {
        setStatus("error");
        setError(
          "Web Speech API is not available in this browser. Talking mode requires Chrome or Edge."
        );
        return;
      }
      setError(null);
      setConfidence(0);
      setStatus("checking");

      try {
        const recognition = new SpeechRecognitionCtor();
        recognition.lang = lang;
        recognition.continuous = false;
        recognition.interimResults = true;

        recognition.onstart = () => {
          if (activeRef.current) setStatus("listening");
        };
        recognition.onresult = (event: any) => {
          const result = event.results[event.results.length - 1];
          const transcript = result[0].transcript;
          const conf = result[0].confidence ?? 0;
          setConfidence(conf);
          if (result.isFinal) {
            onResult(transcript, conf);
          }
        };
        recognition.onerror = (event: any) => {
          if (activeRef.current) {
            setStatus("error");
            setError(event.error || "Speech recognition error.");
          }
        };
        recognition.onend = () => {
          if (activeRef.current && status === "listening") {
            setStatus("idle");
          }
          recognitionRef.current = null;
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch (err: unknown) {
        if (activeRef.current) {
          setStatus("error");
          setError(
            err instanceof Error ? err.message : "Failed to start recognition."
          );
        }
      }
    },
    [SpeechRecognitionCtor, status]
  );

  return { status, confidence, error, start, stop };
}
