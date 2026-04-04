import { Router } from 'express';
import type { HistoryStore } from '../history/store.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function historyRouter(store: HistoryStore): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    const entries = await store.list();
    res.json(entries);
  });

  router.get('/:id', async (req, res) => {
    if (!UUID_RE.test(req.params.id)) {
      res.status(400).json({ error: 'Invalid id' });
      return;
    }
    const session = await store.get(req.params.id);
    if (!session) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    res.json(session);
  });

  return router;
}
