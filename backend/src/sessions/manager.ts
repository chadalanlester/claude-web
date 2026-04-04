import { spawn } from 'child_process';
import { v4 as uuidv4 } from 'uuid';
import { getClaudePath } from '../config.js';
import type { Session, TokenUsage } from './types.js';

const emptyUsage = (): TokenUsage => ({
  inputTokens: 0,
  outputTokens: 0,
  cacheReadTokens: 0,
  cacheWriteTokens: 0,
});

export class SessionManager {
  private sessions = new Map<string, Session>();

  constructor(private readonly historyDir: string) {}

  create(cwd: string): Session {
    const id = uuidv4();
    const proc = spawn(
      getClaudePath(),
      ['--output-format', 'stream-json', '--verbose'],
      {
        cwd,
        stdio: ['pipe', 'pipe', 'pipe'],
        env: { ...process.env },
      }
    );

    const session: Session = {
      id,
      pid: proc.pid!,
      cwd,
      status: 'running',
      startedAt: new Date().toISOString(),
      title: '',
      toolCallCount: 0,
      usage: emptyUsage(),
      messages: [],
      process: proc,
      client: null,
    };

    this.sessions.set(id, session);
    return session;
  }

  get(id: string): Session | undefined {
    return this.sessions.get(id);
  }

  list(): Session[] {
    return Array.from(this.sessions.values());
  }

  async kill(id: string): Promise<void> {
    const session = this.sessions.get(id);
    if (!session) return;

    return new Promise((resolve) => {
      const timeout = setTimeout(() => {
        session.process.kill('SIGKILL');
      }, 2000);

      session.process.once('exit', () => {
        clearTimeout(timeout);
        this.sessions.delete(id);
        resolve();
      });

      session.process.kill('SIGTERM');
    });
  }

  killAll(): Promise<void[]> {
    return Promise.all(Array.from(this.sessions.keys()).map((id) => this.kill(id)));
  }
}
