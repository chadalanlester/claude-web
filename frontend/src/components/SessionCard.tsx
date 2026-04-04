import { useNavigate } from 'react-router-dom';
import StatusBadge from './StatusBadge.tsx';
import { api, type SessionSummary } from '../api/client.ts';

interface Props {
  session: SessionSummary;
  onKilled: () => void;
}

export default function SessionCard({ session, onKilled }: Props) {
  const navigate = useNavigate();

  async function handleKill(e: React.MouseEvent) {
    e.stopPropagation();
    await api.sessions.kill(session.id);
    onKilled();
  }

  const started = new Date(session.startedAt);
  const elapsed = Math.floor((Date.now() - started.getTime()) / 1000);
  const elapsedStr =
    elapsed < 60
      ? `${elapsed}s ago`
      : `${Math.floor(elapsed / 60)}m ${elapsed % 60}s ago`;

  return (
    <div
      style={{
        border: `2px solid ${session.status === 'running' ? 'var(--accent-green)' : 'var(--border)'}`,
        padding: '12px 16px',
        marginBottom: '8px',
        cursor: 'pointer',
      }}
      onClick={() => navigate(`/sessions/${session.id}`)}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <StatusBadge status={session.status} />
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn-ghost" onClick={(e) => { e.stopPropagation(); navigate(`/sessions/${session.id}`); }}>
            [open]
          </button>
          <button className="btn-danger" onClick={handleKill}>
            [kill]
          </button>
        </div>
      </div>
      <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '4px' }}>
        Started {elapsedStr} · {session.toolCallCount} tool calls · {session.cwd}
      </div>
      {session.title && (
        <div style={{ color: 'var(--accent-green)', marginTop: '4px', fontSize: '0.85rem' }}>
          {session.title}
        </div>
      )}
    </div>
  );
}
