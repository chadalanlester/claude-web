import type { WebSocket } from 'ws';
import type { Session, WsInbound, WsOutbound } from './types.js';

export class Bridge {
  constructor(
    private readonly session: Session,
    private readonly onExit?: (session: Session) => Promise<void>
  ) {}

  attach(ws: WebSocket): void {
    this.session.client = ws;

    // pipe stdout lines to the client
    let buffer = '';
    this.session.process.stdout!.on('data', (chunk: Buffer) => {
      buffer += chunk.toString();
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        if (line.trim()) this.handleLine(line);
      }
    });

    this.session.process.stderr!.on('data', (chunk: Buffer) => {
      this.send({ type: 'error', message: chunk.toString() });
    });

    this.session.process.once('exit', async () => {
      this.session.status = 'done';
      this.session.process.stdout!.removeAllListeners();
      this.session.process.stderr!.removeAllListeners();
      this.send({ type: 'done' });                         // send first
      if (this.onExit) await this.onExit(this.session);   // then persist
    });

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
    if (!this.session.title) {
      this.session.title = text.slice(0, 60);
    }
    this.session.messages.push({
      role: 'user',
      text,
      ts: new Date().toISOString(),
    });
    this.session.process.stdin!.write(text + '\n');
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
      this.session.status = 'idle';
      this.send({ type: 'status', status: 'idle' });
    }
  }

  private send(msg: WsOutbound): void {
    if (this.session.client?.readyState === 1) {
      this.session.client.send(JSON.stringify(msg));
    }
  }
}
