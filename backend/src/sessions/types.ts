import type { ChildProcess } from 'child_process';
import type { WebSocket } from 'ws';

export type SessionStatus = 'running' | 'idle' | 'done';

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
}

export interface ToolCall {
  id: string;
  tool: string;
  input: Record<string, unknown>;
  ts: string;
}

export type Message =
  | { role: 'user'; text: string; ts: string }
  | { role: 'assistant'; text: string; ts: string }
  | { role: 'tool_call'; text: string; toolCall: ToolCall; ts: string }
  | { role: 'tool_result'; text: string; ts: string };

export interface Session {
  id: string;
  claudeSessionId: string | null;
  cwd: string;
  status: SessionStatus;
  startedAt: string;
  title: string;
  toolCallCount: number;
  usage: TokenUsage;
  messages: Message[];
  process: ChildProcess | null;
  client: WebSocket | null;
}

// WS message shapes sent from backend → browser
export type WsOutbound =
  | { type: 'output'; text: string; ts: string }
  | { type: 'tool_call'; tool: string; input: Record<string, unknown>; id: string; ts: string }
  | { type: 'tool_result'; id: string; text: string; ts: string }
  | { type: 'usage'; usage: TokenUsage }
  | { type: 'status'; status: SessionStatus }
  | { type: 'done' }
  | { type: 'error'; message: string };

// WS message shapes sent from browser → backend
// Expand with reconnect, interrupt, ping as client features are added
export type WsInbound =
  | { type: 'prompt'; text: string };
