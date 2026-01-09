export enum AppMode {
  DASHBOARD = 'DASHBOARD',
  VOICE_CHAT = 'VOICE_CHAT',
  TEXT_CHAT = 'TEXT_CHAT',
  REPORT_DETAILS = 'REPORT_DETAILS',
}

export interface MoodMetrics {
  happiness: number; // 0-100
  stress: number; // 0-100
  energy: number; // 0-100
}

export interface SessionReport {
  id: string;
  date: string; // ISO string
  summary: string;
  keyTopics: string[];
  metrics: MoodMetrics;
  suggestionForNextTime: string;
  aiObservation: string; // "User seemed tired today"
  transcript: string; // Full text of the conversation
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export interface UserProfile {
  name: string;
  totalSessions: number;
  lastSessionDate: string | null;
}