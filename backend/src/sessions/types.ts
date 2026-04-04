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

export interface Message {
  role: 'user' | 'assistant' | 'tool_call' | 'tool_result';
  text: string;
  toolCall?: ToolCall;
  ts: string;
}

export interface Session {
  id: string;
  pid: number;
  cwd: string;
  status: SessionStatus;
  startedAt: string;
  title: string;
  toolCallCount: number;
  usage: TokenUsage;
  messages: Message[];
  process: ChildProcess;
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
export type WsInbound =
  | { type: 'prompt'; text: string };
