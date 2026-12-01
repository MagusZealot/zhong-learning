# Expo Go reliability — research findings

Ticket: Wayfinder: verify Reading/Writing run reliably in Expo Go (#36)

## Question

Do `expo-speech` (zh-CN audio), `react-native-svg` (canvas), and `react-native-gesture-handler` (finger drawing) run reliably in Expo Go for Reading and Writing, or do any require a dev client / EAS build?

## Findings (primary sources: docs.expo.dev SDK reference, module READMEs)

| Module                              | Expo Go?                                           | Source                                                      | Notes                                                                                                                                                                                                                                                                             |
| ----------------------------------- | -------------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `expo-speech`                       | Yes — "Included in Expo Go"                        | https://docs.expo.dev/versions/latest/sdk/speech            | Android, iOS, Web, expo-go. No config plugin, no API key (uses system TTS voices). iOS physical devices: no sound in silent mode — check ring/silent switch if audio is silent. `getAvailableVoicesAsync()` to pick a zh-CN voice at runtime.                                     |
| `react-native-svg`                  | Yes — `inExpoGo: true`, bundled in Expo Go runtime | https://docs.expo.dev/versions/latest/sdk/svg               | Works without a development build. Install JS with `npx expo install react-native-svg` (picks SDK-compatible version; v15.x needs RN 0.70+, project is RN 0.75 → `expo install` resolves correctly).                                                                              |
| `react-native-gesture-handler`      | Yes — `inExpoGo: true`, "Included in Expo Go"      | https://docs.expo.dev/versions/latest/sdk/gesture-handler   | Android, iOS, Web, expo-go. Works in Expo Go. **Requires wrapping the app root with `GestureHandlerRootView`; gestures are silently not recognized outside it.** Current `src/app.tsx` does NOT wrap with `GestureHandlerRootView` — a real gotcha for Writing's canvas gestures. |
| `expo-speech-recognition` (Talking) | **No** — not in Expo Go                            | https://github.com/jamsch/expo-speech-recognition/issues/64 | Native Swift/Kotlin code not in the pre-built Expo Go app. Maintainer: "you can't actually use it at all in the Expo Go app"; need a development client (`npx expo run:ios                                                                                                        | android`, `npx expo start --dev-client`, or EAS dev build). Confirms Talking must use an EAS development build — matches the destination. |

## Conclusion

- **Reading** (`expo-speech` audio) → runs in Expo Go. ✅
- **Writing** (`react-native-svg` canvas + `react-native-gesture-handler` drawing) → runs in Expo Go. ✅ (with `GestureHandlerRootView` wrapper added at app root)
- **Talking** (`expo-speech-recognition` on-device STT) → **requires EAS development build** (dev client), not Expo Go. ✅ matches destination.

So **no module forces Reading/Writing off Expo Go**. The destination split (Reading/Writing in Expo Go, Talking in EAS dev builds) is feasible as-is. The one code gap is the missing `GestureHandlerRootView` wrapper around `App` (Writing's pan gestures would silently fail in Expo Go without it).

## Sources

- https://docs.expo.dev/versions/latest/sdk/speech (expo-speech reference, inExpoGo)
- https://docs.expo.dev/versions/latest/sdk/svg (react-native-svg reference, inExpoGo: true)
- https://docs.expo.dev/versions/latest/sdk/gesture-handler (gesture-handler reference, inExpoGo: true)
- https://github.com/jamsch/expo-speech-recognition/issues/64 (maintainer: expo-speech-recognition not usable in Expo Go; needs dev client)
- https://docs.expo.dev/develop/development-builds/introduction (development build / expo-dev-client / `npx expo start --dev-client`)
- src/app.tsx:31 (App root — no GestureHandlerRootView wrapper)
