declare module "expo-speech" {
  export type Voice = {
    voiceIdentifier: string;
    name: string;
    language: string;
    gender?: string;
  };

  export type SpeechOptions = {
    voice?: Voice;
    language?: string;
    pitch?: number;
    rate?: number;
    volume?: number;
  };

  export function getAvailableVoicesAsync(): Promise<Voice[]>;
  export function speak(text: string, options?: SpeechOptions): Promise<void>;
  export function stop(): Promise<void>;
}
