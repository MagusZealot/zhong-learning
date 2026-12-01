import { useState, useCallback, useRef, useEffect } from "react";
import {
  ExpoSpeechRecognitionModule,
  type SpeechRecognitionEvent,
} from "expo-speech-recognition";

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
  const subscriptionRef = useRef<{ remove: () => void } | null>(null);
  const activeRef = useRef(true);

  const cleanupSubscription = useCallback(() => {
    if (subscriptionRef.current) {
      subscriptionRef.current.remove();
      subscriptionRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      activeRef.current = false;
      cleanupSubscription();
    };
  }, [cleanupSubscription]);

  const start = useCallback(
    async (
      onResult: (transcript: string, confidence: number) => void,
      lang: string
    ) => {
      if (!activeRef.current) return;
      setError(null);
      setConfidence(0);
      setStatus("checking");

      let available = false;
      try {
        available = await ExpoSpeechRecognitionModule.isRecognitionAvailable();
      } catch {
        available = false;
      }
      if (!available) {
        if (activeRef.current) {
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
        if (activeRef.current) {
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
        if (activeRef.current) {
          setStatus("error");
          setError("Microphone permission is required for Talking mode.");
        }
        return;
      }

      try {
        await ExpoSpeechRecognitionModule.androidTriggerOfflineModelDownload({
          locale: "zh-CN",
        });
      } catch {
        // One-time offline model download; non-fatal if unsupported.
      }

      try {
        await ExpoSpeechRecognitionModule.start({
          lang,
          requiresOnDeviceRecognition: true,
          interimResults: true,
          iosTaskHint: "confirmation",
          androidIntentOptions: { EXTRA_LANGUAGE_MODEL: "web_search" },
        });
        if (!activeRef.current) return;
        const sub = ExpoSpeechRecognitionModule.addListener(
          "result",
          (event: SpeechRecognitionEvent) => {
            const result = event.results?.[0];
            if (!result) return;
            setConfidence(result.confidence ?? 0);
            if (event.isFinal) {
              onResult(result.transcript, result.confidence ?? 0);
            }
          }
        );
        subscriptionRef.current = sub;
        if (activeRef.current) setStatus("listening");
      } catch (err: unknown) {
        if (activeRef.current) {
          setStatus("error");
          setError(
            err instanceof Error ? err.message : "Failed to start recognition."
          );
        }
      }
    },
    []
  );

  const stop = useCallback(() => {
    cleanupSubscription();
    setStatus("idle");
    setConfidence(0);
    setError(null);
  }, [cleanupSubscription]);

  return { status, confidence, error, start, stop };
}
