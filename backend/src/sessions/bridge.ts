import { spawn } from 'child_process';
import type { ChildProcess } from 'child_process';
import type { WebSocket } from 'ws';
import { getClaudePath } from '../config.js';
import type { Session, WsInbound, WsOutbound } from './types.js';

export class Bridge {
  constructor(
    private readonly session: Session,
    private readonly onDestroy?: (session: Session) => Promise<void>
  ) {}

  attach(ws: WebSocket): void {
    this.session.client = ws;

    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString()) as WsInbound;
        if (msg.type === 'prompt') {
          this.sendPrompt(msg.text);
        }
      } catch {
        // ignore malformed messages
      }
    });
  }

  sendPrompt(text: string): void {
    if (this.session.status === 'running') return; // busy — ignore

    if (!this.session.title) {
      this.session.title = text.slice(0, 60);
    }
    const ts = new Date().toISOString();
    this.session.messages.push({ role: 'user', text, ts });
    this.session.status = 'running';
    this.send({ type: 'status', status: 'running' });

    // Spawn a short-lived claude process for this single prompt.
    // --print makes claude non-interactive (no TTY required).
    // --resume links it to the previous conversation turn via claude's own session ID.
    const args = ['--output-format', 'stream-json', '--verbose', '--print', text];
    if (this.session.claudeSessionId) {
      args.push('--resume', this.session.claudeSessionId);
    }

    const proc = spawn(getClaudePath(), args, {
      cwd: this.session.cwd,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env },
    });
    this.session.process = proc;
    this.attachProcess(proc);
  }

  private attachProcess(proc: ChildProcess): void {
    let buffer = '';

    proc.stdout!.on('data', (chunk: Buffer) => {
      buffer += chunk.toString();
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        if (line.trim()) this.handleLine(line);
      }
    });

    proc.stderr!.on('data', (chunk: Buffer) => {
      this.send({ type: 'error', message: chunk.toString() });
    });

    proc.once('exit', () => {
      this.session.process = null;
      if (this.session.status === 'running') {
        this.session.status = 'idle';
        this.send({ type: 'status', status: 'idle' });
      }
    });
  }

  /** Called by SessionManager.kill() — terminates any running subprocess,
   *  signals the client that the session is over, then persists history. */
  async destroy(): Promise<void> {
    if (this.session.process) {
      await new Promise<void>((resolve) => {
        const timeout = setTimeout(() => {
          this.session.process?.kill('SIGKILL');
          resolve();
        }, 2000);
        this.session.process!.once('exit', () => {
          clearTimeout(timeout);
          resolve();
        });
        this.session.process!.kill('SIGTERM');
      });
      this.session.process = null;
    }
    this.session.status = 'done';
    this.send({ type: 'done' });
    if (this.onDestroy) await this.onDestroy(this.session);
  }

  handleLine(line: string): void {
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(line) as Record<string, unknown>;
    } catch {
      return;
    }

    const type = parsed.type as string;
    const ts = new Date().toISOString();

    if (type === 'assistant') {
      type ContentBlock =
        | { type: 'text'; text: string }
        | { type: 'tool_use'; id: string; name: string; input: Record<string, unknown> }
        | { type: string };
      const message = parsed.message as { content?: Array<ContentBlock> };
      for (const block of message?.content ?? []) {
        if (block.type === 'text' && 'text' in block) {
          this.session.messages.push({ role: 'assistant', text: block.text, ts });
          this.send({ type: 'output', text: block.text, ts });
        } else if (block.type === 'tool_use') {
          const tb = block as { type: 'tool_use'; id: string; name: string; input: Record<string, unknown> };
          this.session.toolCallCount++;
          this.session.messages.push({
            role: 'tool_call',
            text: tb.name,
            toolCall: { id: tb.id, tool: tb.name, input: tb.input, ts },
            ts,
          });
          this.send({ type: 'tool_call', tool: tb.name, input: tb.input, id: tb.id, ts });
        }
      }
    } else if (type === 'tool_result') {
      const content = (parsed.content as string) ?? '';
      this.session.messages.push({ role: 'tool_result', text: content, ts });
      this.send({ type: 'tool_result', id: parsed.tool_use_id as string, text: content, ts });
    } else if (type === 'result') {
      // Capture claude's session ID so subsequent prompts resume the conversation.
      if (parsed.session_id) {
        this.session.claudeSessionId = parsed.session_id as string;
      }
      const usage = parsed.usage as Record<string, number> | undefined;
      if (usage) {
        this.session.usage = {
          inputTokens: usage.input_tokens ?? 0,
          outputTokens: usage.output_tokens ?? 0,
          cacheReadTokens: usage.cache_read_input_tokens ?? 0,
          cacheWriteTokens: usage.cache_creation_input_tokens ?? 0,
        };
        this.send({ type: 'usage', usage: this.session.usage });
      }
    }
  }

  private send(msg: WsOutbound): void {
    if (this.session.client?.readyState === 1) {
      this.session.client.send(JSON.stringify(msg));
    }
  }
}
