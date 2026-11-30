// Shim for expo-speech-recognition (installed natively via EAS development build).
// Declares the module so typecheck passes in the JS/Node test environment.
// Device build installs the real package via EAS; this shim is type-only here.

declare module "expo-speech-recognition" {
  export interface SpeechRecognitionResult {
    transcript: string;
    confidence: number;
    isFinal: boolean;
  }

  export interface SpeechRecognitionStartOptions {
    lang: string;
    requiresOnDeviceRecognition?: boolean;
    interimResults?: boolean;
    iosTaskHint?: string;
    androidIntentOptions?: Record<string, unknown>;
    contextualStrings?: string[];
  }

  export interface SpeechRecognitionPermissions {
    granted: boolean;
    canAskAgain?: boolean;
    status?: "granted" | "denied" | "undetermined";
  }

  export interface SpeechRecognitionEvent {
    results: SpeechRecognitionResult[];
    isFinal: boolean;
  }

  export interface ExpoSpeechRecognitionModule {
    start(options: SpeechRecognitionStartOptions): Promise<void>;
    stop(): Promise<void>;
    isRecognitionAvailable(): Promise<boolean>;
    supportsOnDeviceRecognition(): Promise<boolean>;
    requestMicrophonePermissionsAsync(): Promise<SpeechRecognitionPermissions>;
    androidTriggerOfflineModelDownload(options: {
      locale: string;
    }): Promise<void>;
    addListener(
      eventName: "result",
      listener: (event: SpeechRecognitionEvent) => void
    ): { remove: () => void };
    removeAllListeners(): void;
  }

  const ExpoSpeechRecognitionModule: ExpoSpeechRecognitionModule;
  export default ExpoSpeechRecognitionModule;
  export { ExpoSpeechRecognitionModule };
}
