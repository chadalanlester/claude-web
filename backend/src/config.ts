import { execSync } from 'child_process';
import { homedir } from 'os';
import path from 'path';

export function getClaudePath(): string {
  const envPath = process.env.CLAUDE_PATH;
  if (envPath) return envPath;
  try {
    return execSync('which claude', { encoding: 'utf8' }).trim();
  } catch {
    throw new Error(
      'claude CLI not found. Install Claude Code or set CLAUDE_PATH env var.'
    );
  }
}

export const config = {
  port: parseInt(process.env.CLAUDE_WEB_PORT ?? '3001', 10),
  // Loopback by default: binding 0.0.0.0 exposes an unauthenticated server that
  // spawns `claude` subprocesses to the whole LAN, and trips the macOS firewall
  // prompt on every new node binary. Set CLAUDE_WEB_HOST=0.0.0.0 to opt in.
  host: process.env.CLAUDE_WEB_HOST ?? '127.0.0.1',
  historyDir: process.env.CLAUDE_WEB_HISTORY_DIR
    ? path.resolve(process.env.CLAUDE_WEB_HISTORY_DIR)
    : path.join(homedir(), '.claude-web', 'history'),
} as const;
