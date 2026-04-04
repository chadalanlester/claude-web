import { execSync } from 'child_process';
import { homedir } from 'os';
import path from 'path';

function resolveClaudePath(): string {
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
  historyDir: process.env.CLAUDE_WEB_HISTORY_DIR
    ? path.resolve(process.env.CLAUDE_WEB_HISTORY_DIR)
    : path.join(homedir(), '.claude-web', 'history'),
  claudePath: resolveClaudePath(),
} as const;
