import { Router } from 'express';
import type { HistoryStore } from '../history/store.js';

export function historyRouter(store: HistoryStore): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    const entries = await store.list();
    res.json(entries);
  });

  router.get('/:id', async (req, res) => {
    const session = await store.get(req.params.id);
    if (!session) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    res.json(session);
  });

  return router;
}
