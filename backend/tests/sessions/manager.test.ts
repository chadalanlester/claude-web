import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SessionManager } from '../../src/sessions/manager.js';

describe('SessionManager', () => {
  let manager: SessionManager;

  beforeEach(() => {
    manager = new SessionManager('/tmp/test-history');
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('creates a session in idle state without spawning a process', () => {
    const session = manager.create('/some/cwd');
    expect(session.cwd).toBe('/some/cwd');
    expect(session.status).toBe('idle');
    expect(session.process).toBeNull();
    expect(session.claudeSessionId).toBeNull();
    expect(session.id).toMatch(/^[0-9a-f-]{36}$/);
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

  it('kill removes an idle session immediately', async () => {
    const session = manager.create('/cwd');
    await manager.kill(session.id);
    expect(manager.get(session.id)).toBeUndefined();
  });

  it('kill calls bridge.destroy() when a bridge is registered', async () => {
    const session = manager.create('/cwd');
    const bridge = { destroy: vi.fn().mockResolvedValue(undefined) };
    manager.registerBridge(session.id, bridge as unknown as import('../../src/sessions/bridge.js').Bridge);
    await manager.kill(session.id);
    expect(bridge.destroy).toHaveBeenCalledOnce();
    expect(manager.get(session.id)).toBeUndefined();
  });
});
