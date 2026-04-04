import { useEffect, useRef, useState } from 'react';
import type { OutputLine } from '../hooks/useSession.ts';

const TOOL_COLORS: Record<string, string> = {
  Read: 'var(--accent-blue)',
  Edit: 'var(--accent-amber)',
  Write: 'var(--accent-green)',
  Bash: 'var(--accent-purple)',
};

function toolColor(tool: string): string {
  return TOOL_COLORS[tool] ?? 'var(--text-muted)';
}

interface Props { lines: OutputLine[]; }

export default function TerminalOutput({ lines }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);

  useEffect(() => {
    if (autoScroll) bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lines, autoScroll]);

  function handleScroll() {
    const el = containerRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
    setAutoScroll(atBottom);
  }

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      style={{
        flex: 1,
        overflow: 'auto',
        padding: '16px',
        fontFamily: 'var(--font-mono)',
        fontSize: '0.85rem',
        lineHeight: 1.7,
      }}
    >
      {lines.map((line, i) => {
        if (line.kind === 'system') {
          return <div key={i} style={{ color: 'var(--text-muted)' }}>{line.text}</div>;
        }
        if (line.kind === 'output') {
          return <div key={i} style={{ color: 'var(--text)', whiteSpace: 'pre-wrap' }}>{line.text}</div>;
        }
        if (line.kind === 'tool_call') {
          return (
            <ToolCallBlock key={i} tool={line.tool} input={line.input} />
          );
        }
        if (line.kind === 'tool_result') {
          return null; // results are noisy — omit from default view
        }
        return null;
      })}
      <div ref={bottomRef} />
    </div>
  );
}

function ToolCallBlock({ tool, input }: { tool: string; input: Record<string, unknown> }) {
  const [expanded, setExpanded] = useState(false);
  const color = toolColor(tool);
  const preview = Object.values(input)[0];

  return (
    <div
      style={{
        borderLeft: `3px solid ${color}`,
        padding: '4px 8px',
        margin: '4px 0',
        cursor: 'pointer',
      }}
      onClick={() => setExpanded((v) => !v)}
    >
      <span style={{ color, fontWeight: 700 }}>▶ {tool}</span>
      {!expanded && preview != null && (
        <span style={{ color: 'var(--text-muted)', marginLeft: '8px' }}>
          {String(preview).slice(0, 80) || '(empty)'}
        </span>
      )}
      {expanded && (
        <pre style={{ color: 'var(--text-muted)', fontSize: '0.8em', marginTop: '4px' }}>
          {JSON.stringify(input, null, 2)}
        </pre>
      )}
    </div>
  );
}
