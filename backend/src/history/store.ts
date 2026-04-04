import { mkdir, readFile, readdir, writeFile } from 'fs/promises';
import path from 'path';
import type { HistoryEntry, StoredSession } from './types.js';

export class HistoryStore {
  constructor(private readonly dir: string) {}

  private filePath(id: string): string {
    return path.join(this.dir, `${id}.json`);
  }

  async save(session: StoredSession): Promise<void> {
    await mkdir(this.dir, { recursive: true });
    await writeFile(this.filePath(session.id), JSON.stringify(session, null, 2));
  }

  async get(id: string): Promise<StoredSession | null> {
    try {
      const raw = await readFile(this.filePath(id), 'utf8');
      return JSON.parse(raw) as StoredSession;
    } catch {
      return null;
    }
  }

  async list(): Promise<HistoryEntry[]> {
    try {
      const files = await readdir(this.dir);
      const entries = await Promise.all(
        files
          .filter((f) => f.endsWith('.json'))
          .map(async (f) => {
            const raw = await readFile(path.join(this.dir, f), 'utf8');
            const s = JSON.parse(raw) as StoredSession;
            return {
              id: s.id,
              title: s.title,
              cwd: s.cwd,
              startedAt: s.startedAt,
              endedAt: s.endedAt,
              durationMs: s.durationMs,
              toolCallCount: s.toolCallCount,
            } satisfies HistoryEntry;
          })
      );
      return entries.sort(
        (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
      );
    } catch {
      return [];
    }
  }
}
