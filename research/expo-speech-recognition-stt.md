# Research: expo-speech-recognition on-device STT requirements, accuracy, offline for Talking mode

Ticket: Wayfinder: expo-speech-recognition on-device STT (zh-CN) requirements (#7)
Map: Wayfinder map: offline-first HSK 3.0 Chinese app (Bands 1–9) (#1)
Type: research (AFK)
Status: resolved

## Decision

Use **expo-speech-recognition** (community package jamsch/expo-speech-recognition, v58.0.2, MIT) for Talking mode on-device STT. It wraps iOS SFSpeechRecognizer, Android SpeechRecognizer, and Web SpeechRecognition. Requires an Expo **Development Build** (config plugin edits native manifest/Info.plist; not compatible with Expo Go). zh-CN recognition works via `lang: "zh-CN"`; fully offline via `requiresOnDeviceRecognition: true` (iOS SFSpeechRecognizer on-device; Android requires `com.google.android.as` + offline model download).

## On-device requirements

- **Expo Development Build required.** The package ships a config plugin that modifies:
  - Android: `AndroidManifest.xml` (RECORD_AUDIO permission, package visibility for `com.google.android.googlequicksearchbox`)
  - iOS: `Info.plist` (microphone + speech recognition usage descriptions)
  - Cannot run in Expo Go; needs `npx expo prebuild` / `npx expo run:android` / `npx expo run:ios` or EAS Build.
- Config via `app.json` plugins:
  ```js
  [
    "expo-speech-recognition",
    {
      microphonePermission: "Allow $(PRODUCT_NAME) to use the microphone.",
      speechRecognitionPermission:
        "Allow $(PRODUCT_NAME) to use speech recognition.",
      androidSpeechServicePackages: ["com.google.android.googlequicksearchbox"],
    },
  ];
  ```
- Permissions (request at runtime before `start()`):
  - Android: `RECORD_AUDIO`
  - iOS: microphone (`AVAudioSession.RecordPermission`) + speech recognition (`SFSpeechRecognizer.requestAuthorization()`)
  - Use `requestMicrophonePermissionsAsync()` to request mic only (sufficient when using on-device recognition on iOS); `requestSpeechRecognizerPermissionsAsync()` only needed for network-based iOS recognition.

## zh-CN STT accuracy

- Pass `lang: "zh-CN"` to `start()`. Recognition engine is platform-provided (Siri on iOS, Google on Android).
- Accuracy is platform-dependent; single-word/short-phrase prompts (single Hanzi) are the hardest case:
  - iOS: set `iosTaskHint: "confirmation"` to improve short-utterance accuracy.
  - Android: use `androidIntentOptions: { EXTRA_LANGUAGE_MODEL: "web_search" }` (Google recommends `web_search` over `free_form` for short prompts).
- Consider `contextualStrings` to bias recognition toward target Hanzi/vocabulary.
- Result events carry `transcript` + `confidence` (0–1) so the app can judge match quality against the target Hanzi (the app's own comparison logic, ticket #11/#15).

## Offline

- **Fully offline via `requiresOnDeviceRecognition: true`:**
  - iOS: SFSpeechRecognizer performs on-device recognition (no network, no speech-recognition permission needed on iOS — mic only).
  - Android 13+: requires `com.google.android.as` (Android System Intelligence) service and an offline language model downloaded via `androidTriggerOfflineModelDownload({ locale: "zh-CN" })`; `getSupportedLocales()` lists installed on-device locales. Android 12 and below do NOT support on-device recognition (falls back to network-based Google).
- Network-based recognition (default, `requiresOnDeviceRecognition: false`) sends audio to Apple/Google servers — not suitable for an offline-first app; must enable on-device for Talking mode.

## API surface relevant to Talking mode

```ts
import { ExpoSpeechRecognitionModule } from "expo-speech-recognition";

const perms =
  await ExpoSpeechRecognitionModule.requestMicrophonePermissionsAsync();
if (!perms.granted) return;

ExpoSpeechRecognitionModule.start({
  lang: "zh-CN",
  requiresOnDeviceRecognition: true,
  interimResults: true,
  iosTaskHint: "confirmation",
  androidIntentOptions: { EXTRA_LANGUAGE_MODEL: "web_search" },
  contextualStrings: [targetHanzi],
});

// Listen to 'result' events: event.results[0]?.transcript, event.isFinal, confidence
```

## Error handling

Relevant error codes: `language-not-supported` (zh-CN not available on device), `not-allowed` (permission denied or on-device unavailable for locale), `network` (network recognition failed), `no-speech`, `service-not-allowed`. Check `isRecognitionAvailable()` and `supportsOnDeviceRecognition()` before starting.

## Notes

- Web platform supported via SpeechRecognition API, but the app targets device only (Expo Development Build on device, per map standing preferences).
- Android offline model must be downloaded per-locale at first use; plan a one-time download flow for zh-CN.
- Audio recording can be persisted (`recordingOptions.persist`) if the app wants to keep utterances for review — optional, not required for the talking comparison.
