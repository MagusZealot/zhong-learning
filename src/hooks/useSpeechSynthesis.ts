import { useCallback } from "react";
import { speak, getAvailableVoicesAsync } from "expo-speech";
import type { Voice } from "expo-speech";

export function useSpeechSynthesis() {
  const speakText = useCallback(
    async (text: string, lang: string = "zh-CN") => {
      try {
        const voices = await getAvailableVoicesAsync();
        const prefix = lang.split("-")[0];
        const zhVoice = voices.find((v: Voice) =>
          String(v.language ?? "").startsWith(prefix)
        );
        await speak(text, { voice: zhVoice, language: lang });
      } catch {
        // Audio unavailable on this build; silently no-op.
      }
    },
    []
  );

  return { speak: speakText };
}
