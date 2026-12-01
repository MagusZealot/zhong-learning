import { useCallback } from "react";

export function useSpeechSynthesis() {
  const speakText = useCallback(
    async (text: string, lang: string = "zh-CN") => {
      try {
        if (typeof window === "undefined" || !window.speechSynthesis) return;
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = lang;
        const prefix = lang.split("-")[0];
        const voices = window.speechSynthesis.getVoices();
        const voice = voices.find((v: SpeechSynthesisVoice) =>
          v.lang.startsWith(prefix)
        );
        if (voice) utterance.voice = voice;
        window.speechSynthesis.speak(utterance);
      } catch {
        // Audio unavailable on this build; silently no-op.
      }
    },
    []
  );

  return { speak: speakText };
}
