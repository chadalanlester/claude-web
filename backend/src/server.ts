import http from 'http';
import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import { config } from './config.js';
import { SessionManager } from './sessions/manager.js';
import { Bridge } from './sessions/bridge.js';
import { HistoryStore } from './history/store.js';
import { sessionsRouter } from './routes/sessions.js';
import { historyRouter } from './routes/history.js';
import { statsRouter } from './routes/stats.js';

const app = express();
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

const store = new HistoryStore(config.historyDir);
const manager = new SessionManager(config.historyDir);

app.use('/api/sessions', sessionsRouter(manager));
app.use('/api/history', historyRouter(store));
app.use('/api/stats', statsRouter(manager));

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (req, socket, head) => {
  const match = req.url?.match(/^\/ws\/([^/]+)$/);
  if (!match) {
    socket.destroy();
    return;
  }
  const sessionId = match[1];
  const session = manager.get(sessionId);
  if (!session) {
    socket.destroy();
    return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => {
    const bridge = new Bridge(session, async (completedSession) => {
      await store.save({
        id: completedSession.id,
        title: completedSession.title || '(untitled)',
        cwd: completedSession.cwd,
        startedAt: completedSession.startedAt,
        endedAt: new Date().toISOString(),
        durationMs: Date.now() - new Date(completedSession.startedAt).getTime(),
        toolCallCount: completedSession.toolCallCount,
        usage: completedSession.usage,
        messages: completedSession.messages,
      });
    });
    manager.registerBridge(sessionId, bridge);
    bridge.attach(ws);
  });
});

// Graceful shutdown
async function shutdown(): Promise<void> {
  console.log('\nShutting down — killing all sessions...');
  await manager.killAll();
  server.close(() => process.exit(0));
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

server.listen(config.port, () => {
  console.log(`claude-web backend running on http://localhost:${config.port}`);
  console.log(`History dir: ${config.historyDir}`);
});

export { app, manager, store };
