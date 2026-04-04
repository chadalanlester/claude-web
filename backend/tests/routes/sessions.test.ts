import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import { sessionsRouter } from '../../src/routes/sessions.js';

vi.mock('child_process', () => ({ spawn: vi.fn(), execFile: vi.fn() }));
vi.mock('../../src/config.js', () => ({
  config: { historyDir: '/tmp' },
  getClaudePath: vi.fn().mockReturnValue('/usr/bin/claude'),
}));

// Minimal mock SessionManager
class MockManager {
  private sessions = new Map<string, Record<string, unknown>>();
  create(cwd: string) {
    const s = { id: 'test-uuid', pid: 1, cwd, status: 'running', startedAt: new Date().toISOString(), title: '', toolCallCount: 0, usage: {} };
    this.sessions.set('test-uuid', s);
    return s;
  }
  list() { return [...this.sessions.values()]; }
  get(id: string) { return this.sessions.get(id); }
  async kill(id: string) { this.sessions.delete(id); }
}

describe('POST /api/sessions', () => {
  let app: express.Application;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.use('/api/sessions', sessionsRouter(new MockManager() as never));
  });

  it('returns 201 with session data when given valid cwd', async () => {
    const res = await request(app).post('/api/sessions').send({ cwd: '/tmp' });
    expect(res.status).toBe(201);
    expect(res.body.id).toBe('test-uuid');
    expect(res.body.status).toBe('running');
  });

  it('returns 400 when cwd is missing', async () => {
    const res = await request(app).post('/api/sessions').send({});
    expect(res.status).toBe(400);
  });
});
