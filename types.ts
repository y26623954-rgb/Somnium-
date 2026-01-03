export enum AppState {
  IDLE = 'IDLE',
  CONNECTING = 'CONNECTING',
  ACTIVE = 'ACTIVE',
  ERROR = 'ERROR'
}

export interface AudioVisualizerData {
  volume: number; // 0.0 to 1.0
}

export interface LiveConnectionCallbacks {
  onStateChange: (state: AppState) => void;
  onVolumeChange: (volume: number, isAiSpeaking: boolean) => void;
  onError: (error: string) => void;
}

export type VoiceName = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';

export interface LiveConfig {
  voiceName: VoiceName;
  sampleRate: number;
}