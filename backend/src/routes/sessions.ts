import { Router } from 'express';
import { z } from 'zod';
import type { SessionManager } from '../sessions/manager.js';

const CreateSchema = z.object({ cwd: z.string().min(1) });

export function sessionsRouter(manager: SessionManager): Router {
  const router = Router();

  router.post('/', (req, res) => {
    const result = CreateSchema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({ error: result.error.flatten() });
      return;
    }
    const session = manager.create(result.data.cwd);
    res.status(201).json({
      id: session.id,
      pid: session.pid,
      cwd: session.cwd,
      status: session.status,
      startedAt: session.startedAt,
      title: session.title,
      toolCallCount: session.toolCallCount,
    });
  });

  router.get('/', (_req, res) => {
    res.json(
      manager.list().map((s) => ({
        id: s.id,
        pid: s.pid,
        cwd: s.cwd,
        status: s.status,
        startedAt: s.startedAt,
        title: s.title,
        toolCallCount: s.toolCallCount,
        usage: s.usage,
      }))
    );
  });

  router.delete('/:id', async (req, res) => {
    const session = manager.get(req.params.id);
    if (!session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }
    await manager.kill(req.params.id);
    res.status(204).send();
  });

  return router;
}
