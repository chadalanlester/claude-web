import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EventEmitter } from 'events';
import { Bridge } from '../../src/sessions/bridge.js';
import type { Session } from '../../src/sessions/types.js';
import type { WebSocket } from 'ws';

function makeSession(overrides: Partial<Session> = {}): Session {
  const stdout = new EventEmitter();
  const stderr = new EventEmitter();
  const stdin = { write: vi.fn(), end: vi.fn() } as unknown as NodeJS.WritableStream;
  const proc = new EventEmitter();
  (proc as unknown as Record<string, unknown>).stdout = stdout;
  (proc as unknown as Record<string, unknown>).stderr = stderr;
  (proc as unknown as Record<string, unknown>).stdin = stdin;
  (proc as unknown as Record<string, unknown>).pid = 1;
  (proc as unknown as Record<string, unknown>).kill = vi.fn();

  return {
    id: 'test-id',
    pid: 1,
    cwd: '/tmp',
    status: 'running',
    startedAt: new Date().toISOString(),
    title: '',
    toolCallCount: 0,
    usage: { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 },
    messages: [],
    process: proc as unknown as import('child_process').ChildProcess,
    client: null,
    ...overrides,
  };
}

function makeWs(): WebSocket {
  return { send: vi.fn(), readyState: 1, on: vi.fn() } as unknown as WebSocket;
}

describe('Bridge', () => {
  it('forwards text output to websocket client', () => {
    const session = makeSession();
    const ws = makeWs();
    const bridge = new Bridge(session);
    bridge.attach(ws);

    bridge.handleLine(
      JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text: 'Hello!' }] } })
    );

    expect(ws.send).toHaveBeenCalledWith(
      expect.stringContaining('"type":"output"')
    );
  });

  it('accumulates usage tokens', () => {
    const session = makeSession();
    const bridge = new Bridge(session);

    bridge.handleLine(
      JSON.stringify({ type: 'result', usage: { input_tokens: 100, output_tokens: 200, cache_read_input_tokens: 10, cache_creation_input_tokens: 5 } })
    );

    expect(session.usage.inputTokens).toBe(100);
    expect(session.usage.outputTokens).toBe(200);
    expect(session.usage.cacheReadTokens).toBe(10);
    expect(session.usage.cacheWriteTokens).toBe(5);
  });

  it('sets session title from first user message', () => {
    const session = makeSession();
    const bridge = new Bridge(session);

    bridge.sendPrompt('fix the login bug in auth middleware');
    expect(session.title).toBe('fix the login bug in auth middleware');
  });

  it('truncates long titles to 60 chars', () => {
    const session = makeSession();
    const bridge = new Bridge(session);

    bridge.sendPrompt('a'.repeat(100));
    expect(session.title.length).toBe(60);
  });
});
