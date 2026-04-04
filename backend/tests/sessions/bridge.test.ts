import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { EventEmitter } from 'events';
import type { ChildProcess } from 'child_process';

// Mock child_process and config before importing Bridge
vi.mock('child_process', () => ({ spawn: vi.fn() }));
vi.mock('../../src/config.js', () => ({
  getClaudePath: vi.fn().mockReturnValue('/usr/local/bin/claude'),
}));

const { spawn } = await import('child_process');
const { Bridge } = await import('../../src/sessions/bridge.js');
import type { Session } from '../../src/sessions/types.js';
import type { WebSocket } from 'ws';

function makeMockProc(): ChildProcess {
  const proc = new EventEmitter() as unknown as ChildProcess;
  const stdout = new EventEmitter();
  const stderr = new EventEmitter();
  (proc as unknown as Record<string, unknown>).stdout = stdout;
  (proc as unknown as Record<string, unknown>).stderr = stderr;
  (proc as unknown as Record<string, unknown>).kill = vi.fn();
  return proc;
}

function makeSession(overrides: Partial<Session> = {}): Session {
  return {
    id: 'test-id',
    claudeSessionId: null,
    cwd: '/tmp',
    status: 'idle',
    startedAt: new Date().toISOString(),
    title: '',
    toolCallCount: 0,
    usage: { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 },
    messages: [],
    process: null,
    client: null,
    ...overrides,
  };
}

function makeWs(): WebSocket {
  return { send: vi.fn(), readyState: 1, on: vi.fn() } as unknown as WebSocket;
}

describe('Bridge', () => {
  beforeEach(() => {
    vi.mocked(spawn).mockReturnValue(makeMockProc());
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('forwards text output to websocket client', () => {
    const session = makeSession();
    const ws = makeWs();
    const bridge = new Bridge(session);
    bridge.attach(ws);
    bridge.sendPrompt('hello');

    bridge.handleLine(
      JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text: 'Hello!' }] } })
    );

    expect(ws.send).toHaveBeenCalledWith(
      expect.stringContaining('"type":"output"')
    );
  });

  it('accumulates usage tokens from result event', () => {
    const session = makeSession();
    const bridge = new Bridge(session);
    bridge.attach(makeWs());
    bridge.sendPrompt('test');

    bridge.handleLine(
      JSON.stringify({
        type: 'result',
        session_id: 'claude-abc-123',
        usage: { input_tokens: 100, output_tokens: 200, cache_read_input_tokens: 10, cache_creation_input_tokens: 5 },
      })
    );

    expect(session.usage.inputTokens).toBe(100);
    expect(session.usage.outputTokens).toBe(200);
    expect(session.usage.cacheReadTokens).toBe(10);
    expect(session.usage.cacheWriteTokens).toBe(5);
  });

  it('captures claudeSessionId from result event', () => {
    const session = makeSession();
    const bridge = new Bridge(session);
    bridge.attach(makeWs());
    bridge.sendPrompt('hi');

    bridge.handleLine(
      JSON.stringify({ type: 'result', session_id: 'claude-xyz-789' })
    );

    expect(session.claudeSessionId).toBe('claude-xyz-789');
  });

  it('spawns claude with --resume when claudeSessionId is set', () => {
    const session = makeSession({ claudeSessionId: 'existing-session' });
    const bridge = new Bridge(session);
    bridge.attach(makeWs());
    bridge.sendPrompt('second prompt');

    expect(spawn).toHaveBeenCalledWith(
      '/usr/local/bin/claude',
      expect.arrayContaining(['--resume', 'existing-session']),
      expect.any(Object)
    );
  });

  it('sets session title from first user message', () => {
    const session = makeSession();
    const bridge = new Bridge(session);
    bridge.attach(makeWs());
    bridge.sendPrompt('fix the login bug in auth middleware');
    expect(session.title).toBe('fix the login bug in auth middleware');
  });

  it('truncates long titles to 60 chars', () => {
    const session = makeSession();
    const bridge = new Bridge(session);
    bridge.attach(makeWs());
    bridge.sendPrompt('a'.repeat(100));
    expect(session.title.length).toBe(60);
  });

  it('ignores duplicate prompt while running', () => {
    const session = makeSession();
    const bridge = new Bridge(session);
    bridge.attach(makeWs());
    bridge.sendPrompt('first');
    bridge.sendPrompt('second'); // should be ignored
    expect(spawn).toHaveBeenCalledOnce();
  });
});
