import { mkdtemp, rm } from 'fs/promises';
import { tmpdir } from 'os';
import path from 'path';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { HistoryStore } from '../../src/history/store.js';
import type { StoredSession } from '../../src/history/types.js';

const makeSession = (id: string): StoredSession => ({
  id,
  title: 'test session',
  cwd: '/tmp',
  startedAt: new Date().toISOString(),
  endedAt: new Date().toISOString(),
  durationMs: 1000,
  toolCallCount: 2,
  usage: { inputTokens: 100, outputTokens: 200, cacheReadTokens: 0, cacheWriteTokens: 0 },
  messages: [
    { role: 'user', text: 'hello', ts: new Date().toISOString() },
    { role: 'assistant', text: 'world', ts: new Date().toISOString() },
  ],
});

describe('HistoryStore', () => {
  let dir: string;
  let store: HistoryStore;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'claude-web-test-'));
    store = new HistoryStore(dir);
  });

  afterEach(async () => {
    await rm(dir, { recursive: true });
  });

  it('saves and retrieves a session', async () => {
    const session = makeSession('abc123');
    await store.save(session);
    const result = await store.get('abc123');
    expect(result).toEqual(session);
  });

  it('returns null for unknown id', async () => {
    const result = await store.get('nonexistent');
    expect(result).toBeNull();
  });

  it('lists all saved sessions as HistoryEntry', async () => {
    await store.save(makeSession('aaa'));
    await store.save(makeSession('bbb'));
    const entries = await store.list();
    const ids = entries.map((e) => e.id).sort();
    expect(ids).toEqual(['aaa', 'bbb']);
  });

  it('list returns entries sorted newest first', async () => {
    const older = makeSession('old');
    older.startedAt = '2026-01-01T00:00:00Z';
    const newer = makeSession('new');
    newer.startedAt = '2026-04-01T00:00:00Z';
    await store.save(older);
    await store.save(newer);
    const entries = await store.list();
    expect(entries[0].id).toBe('new');
  });
});
