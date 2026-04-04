import { Router } from 'express';
import { execFile } from 'child_process';
import { promisify } from 'util';
import type { SessionManager } from '../sessions/manager.js';

const execFileAsync = promisify(execFile);

async function getRtkSavings(): Promise<{ percent: number | null; raw: string }> {
  try {
    const { stdout } = await execFileAsync('rtk', ['gain'], { timeout: 5000 });
    // Parse "68%" from rtk gain output — format: "Token savings: 68% (-2.1M tokens)"
    const match = stdout.match(/(\d+(?:\.\d+)?)%/);
    return { percent: match ? parseFloat(match[1]) : null, raw: stdout.trim() };
  } catch {
    return { percent: null, raw: 'rtk not available' };
  }
}

export function statsRouter(manager: SessionManager): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    const sessions = manager.list();
    const todayUsage = sessions.reduce(
      (acc, s) => ({
        inputTokens: acc.inputTokens + s.usage.inputTokens,
        outputTokens: acc.outputTokens + s.usage.outputTokens,
        cacheReadTokens: acc.cacheReadTokens + s.usage.cacheReadTokens,
        cacheWriteTokens: acc.cacheWriteTokens + s.usage.cacheWriteTokens,
      }),
      { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 }
    );

    const rtk = await getRtkSavings();
    res.json({
      today: todayUsage,
      rtk,
      fetchedAt: new Date().toISOString(),
    });
  });

  return router;
}
