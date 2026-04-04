import { useNavigate } from 'react-router-dom';
import type { HistoryEntry as HistoryEntryType } from '../api/client.ts';

function duration(ms: number): string {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}m ${s % 60}s`;
}

export default function HistoryEntry({ entry }: { entry: HistoryEntryType }) {
  const navigate = useNavigate();
  const date = new Date(entry.startedAt);
  const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const timeStr = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  return (
    <div
      onClick={() => navigate(`/history/${entry.id}`)}
      style={{
        borderLeft: '3px solid var(--border)',
        padding: '8px 12px',
        marginBottom: '6px',
        cursor: 'pointer',
      }}
      onMouseEnter={(e) => ((e.currentTarget as HTMLDivElement).style.borderLeftColor = 'var(--accent-blue)')}
      onMouseLeave={(e) => ((e.currentTarget as HTMLDivElement).style.borderLeftColor = 'var(--border)')}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span style={{ fontWeight: 700 }}>{entry.title || '(untitled)'}</span>
        <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{dateStr} {timeStr}</span>
      </div>
      <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '2px' }}>
        {entry.cwd} · {entry.toolCallCount} tool calls · {duration(entry.durationMs)}
      </div>
    </div>
  );
}
