const BASE = '/api';

export interface SessionSummary {
  id: string;
  pid: number;
  cwd: string;
  status: 'running' | 'idle' | 'done';
  startedAt: string;
  title: string;
  toolCallCount: number;
  usage: TokenUsage;
}

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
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

export interface StoredSession extends HistoryEntry {
  usage: TokenUsage;
  messages: StoredMessage[];
}

export interface StoredMessage {
  role: 'user' | 'assistant' | 'tool_call' | 'tool_result';
  text: string;
  toolCall?: { id: string; tool: string; input: Record<string, unknown>; ts: string };
  ts: string;
}

export interface Stats {
  today: TokenUsage;
  rtk: { percent: number | null; raw: string };
  fetchedAt: string;
}

async function json<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, init);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json() as Promise<T>;
}

export const api = {
  sessions: {
    list: () => json<SessionSummary[]>('/sessions'),
    create: (cwd: string) =>
      json<SessionSummary>('/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cwd }),
      }),
    kill: (id: string) =>
      fetch(`${BASE}/sessions/${id}`, { method: 'DELETE' }),
  },
  history: {
    list: () => json<HistoryEntry[]>('/history'),
    get: (id: string) => json<StoredSession>(`/history/${id}`),
  },
  stats: {
    get: () => json<Stats>('/stats'),
  },
};
