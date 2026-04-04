import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { ChildProcess } from 'child_process';
import { EventEmitter } from 'events';

// Mock child_process before importing manager
vi.mock('child_process', () => ({
  spawn: vi.fn(),
}));

vi.mock('../../src/config.js', () => ({
  getClaudePath: vi.fn().mockReturnValue('/usr/local/bin/claude'),
}));

const { spawn } = await import('child_process');
const { SessionManager } = await import('../../src/sessions/manager.js');

function makeMockProcess(): ChildProcess {
  const proc = new EventEmitter() as unknown as ChildProcess;
  const stdin = new EventEmitter() as unknown as NodeJS.WritableStream;
  (stdin as unknown as Record<string, unknown>).write = vi.fn();
  (stdin as unknown as Record<string, unknown>).end = vi.fn();
  const stdout = new EventEmitter();
  const stderr = new EventEmitter();
  (proc as unknown as Record<string, unknown>).stdin = stdin;
  (proc as unknown as Record<string, unknown>).stdout = stdout;
  (proc as unknown as Record<string, unknown>).stderr = stderr;
  (proc as unknown as Record<string, unknown>).pid = 12345;
  (proc as unknown as Record<string, unknown>).kill = vi.fn();
  return proc;
}

describe('SessionManager', () => {
  let manager: SessionManager;

  beforeEach(() => {
    manager = new SessionManager('/tmp/test-history');
    vi.mocked(spawn).mockReturnValue(makeMockProcess());
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('creates a session and returns it', () => {
    const session = manager.create('/some/cwd');
    expect(session.cwd).toBe('/some/cwd');
    expect(session.status).toBe('running');
    expect(session.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(spawn).toHaveBeenCalledWith(
      '/usr/local/bin/claude',
      ['--output-format', 'stream-json', '--verbose'],
      expect.objectContaining({ cwd: '/some/cwd' })
    );
  });

  it('lists created sessions', () => {
    manager.create('/cwd1');
    manager.create('/cwd2');
    expect(manager.list()).toHaveLength(2);
  });

  it('gets a session by id', () => {
    const session = manager.create('/cwd');
    expect(manager.get(session.id)).toBe(session);
  });

  it('returns undefined for unknown id', () => {
    expect(manager.get('unknown')).toBeUndefined();
  });

  it('kill sends SIGTERM then removes from list after exit', async () => {
    const mockProc = makeMockProcess();
    vi.mocked(spawn).mockReturnValue(mockProc);
    const session = manager.create('/cwd');
    const killPromise = manager.kill(session.id);
    // simulate process exit
    (mockProc as EventEmitter).emit('exit', 0, null);
    await killPromise;
    expect(mockProc.kill).toHaveBeenCalledWith('SIGTERM');
    expect(manager.get(session.id)).toBeUndefined();
  });
});
