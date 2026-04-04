import { v4 as uuidv4 } from 'uuid';
import type { Bridge } from './bridge.js';
import type { Session, TokenUsage } from './types.js';

const emptyUsage = (): TokenUsage => ({
  inputTokens: 0,
  outputTokens: 0,
  cacheReadTokens: 0,
  cacheWriteTokens: 0,
});

export class SessionManager {
  private sessions = new Map<string, Session>();
  private bridges = new Map<string, Bridge>();

  constructor(private readonly historyDir: string) {}

  create(cwd: string): Session {
    const id = uuidv4();
    const session: Session = {
      id,
      claudeSessionId: null,
      cwd,
      status: 'idle',
      startedAt: new Date().toISOString(),
      title: '',
      toolCallCount: 0,
      usage: emptyUsage(),
      messages: [],
      process: null,
      client: null,
    };
    this.sessions.set(id, session);
    return session;
  }

  registerBridge(id: string, bridge: Bridge): void {
    this.bridges.set(id, bridge);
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

    const bridge = this.bridges.get(id);
    if (bridge) {
      await bridge.destroy();
      this.bridges.delete(id);
    } else if (session.process) {
      await new Promise<void>((resolve) => {
        const timeout = setTimeout(() => {
          session.process?.kill('SIGKILL');
          resolve();
        }, 2000);
        session.process!.once('exit', () => {
          clearTimeout(timeout);
          resolve();
        });
        session.process!.kill('SIGTERM');
      });
    }

    this.sessions.delete(id);
  }

  killAll(): Promise<void[]> {
    return Promise.all(Array.from(this.sessions.keys()).map((id) => this.kill(id)));
  }
}
