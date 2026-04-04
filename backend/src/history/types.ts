import type { Message, TokenUsage } from '../sessions/types.js';

export interface StoredSession {
  id: string;
  title: string;
  cwd: string;
  startedAt: string;
  endedAt: string;
  durationMs: number;
  toolCallCount: number;
  usage: TokenUsage;
  messages: Message[];
}

export interface HistoryEntry {
  id: string;
  title: string;
  cwd: string;
  startedAt: string;
  endedAt: string;
  durationMs: number;
  toolCallCount: number;
}
