# Research: expo-speech zh-CN voices, offline audio, licensing/quota for Reading mode

Ticket: Wayfinder: expo-speech zh-CN voices & offline audio for Reading (#6)
Map: Wayfinder map: offline-first HSK 3.0 Chinese app (Bands 1–9) (#1)
Type: research (AFK)
Status: resolved

## Decision

Use **expo-speech** (official Expo SDK package, v58.0.4) for Reading mode text-to-speech. It uses platform-native TTS (Android TTS engine, iOS AVSpeechSynthesisVoice, Web Speech API), works offline, requires no cloud API key, has no quota, and needs no EAS-specific build beyond being an Expo module (compatible with Expo Go and development builds).

## Voices

- Voices are **device-dependent**, not bundled with the app. Query at runtime via `Speech.getAvailableVoicesAsync()`, which returns `Voice[]` (each: `identifier`, `language`, `name`, `quality`).
- There is **no hardcoded zh-CN voice list**. At app startup, call `getAvailableVoicesAsync()` and filter where `language` starts with `zh` (e.g. `zh-CN`).
- Voice `identifier` format is platform-specific (Android: voice name; iOS: AVSpeechSynthesisVoice identifier; web: voiceURI). Never hardcode; always select from the runtime list.
- `VoiceQuality` enum: `Default` | `Enhanced` (platform-dependent availability).

## Offline behavior

- **Works fully offline.** TTS is synthesized by the platform's built-in speech engine; no network request is made.
- No audio files need to be bundled for Reading mode — the device speaks pinyin/definitions directly from text.

## Licensing / quota

- **No licensing or quota concerns.** expo-speech is an Expo module (MIT via Expo) that wraps platform TTS; it is not a cloud speech API. No API key, no usage caps, no per-call cost.
- Package: `expo-speech`, latest ~58.0.4, installed via `npx expo install expo-speech`.
- Platforms: Android, iOS, Web, Expo Go.

## Caveats

- **iOS silent mode:** `expo-speech` won't produce sound if the device is in silent mode. Tell users to disable silent mode / use the ringer switch.
- `Speech.maxSpeechInputLength` is platform-dependent (iOS returns `Number.MAX_VALUE`). Keep spoken text (pinyin + definition) well under limits.
- `Speech.speak(text, options)` queues utterances; call `Speech.stop()` to interrupt.

## API surface relevant to Reading mode

```js
import * as Speech from "expo-speech";

const voices = await Speech.getAvailableVoicesAsync();
const zhVoices = voices.filter((v) => v.language.startsWith("zh"));

Speech.speak(pinyinText, {
  voice: zhVoice.identifier,
  language: "zh-CN",
  rate: 1.0,
  pitch: 1.0,
  volume: 1.0,
  onDone: () => {
    /* utterance finished */
  },
  onError: (err) => {
    /* handle */
  },
});
```
