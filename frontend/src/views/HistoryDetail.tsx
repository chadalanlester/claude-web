import { useParams, useNavigate } from 'react-router-dom';
import { useHistoryDetail } from '../hooks/useHistory.ts';

const TOOL_COLORS: Record<string, string> = {
  Read: 'var(--accent-blue)',
  Edit: 'var(--accent-amber)',
  Write: 'var(--accent-green)',
  Bash: 'var(--accent-purple)',
};

export default function HistoryDetail() {
  const { id } = useParams<{ id: string }>();
  const { session, loading } = useHistoryDetail(id!);
  const navigate = useNavigate();

  if (loading) return <div className="page" style={{ color: 'var(--text-muted)' }}>Loading...</div>;
  if (!session) return <div className="page" style={{ color: 'var(--accent-red)' }}>Session not found.</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 16px', borderBottom: '1px solid var(--border)', background: 'var(--bg-surface)' }}>
        <button onClick={() => navigate('/history')} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '1rem', cursor: 'pointer' }}>←</button>
        <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>{session.title || '(untitled)'}</span>
        <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{session.cwd}</span>
      </div>
      <div style={{ flex: 1, overflow: 'auto', padding: '16px', fontFamily: 'var(--font-mono)', fontSize: '0.85rem', lineHeight: 1.7 }}>
        {session.messages.map((msg, i) => {
          if (msg.role === 'user') {
            return <div key={i} style={{ color: 'var(--text-muted)', marginBottom: '4px' }}>$ {msg.text}</div>;
          }
          if (msg.role === 'assistant') {
            return <div key={i} style={{ color: 'var(--text)', whiteSpace: 'pre-wrap', marginBottom: '4px' }}>{msg.text}</div>;
          }
          if (msg.role === 'tool_call' && msg.toolCall) {
            const color = TOOL_COLORS[msg.toolCall.tool] ?? 'var(--text-muted)';
            const preview = Object.values(msg.toolCall.input)[0];
            return (
              <div key={i} style={{ borderLeft: `3px solid ${color}`, padding: '2px 8px', margin: '2px 0' }}>
                <span style={{ color, fontWeight: 700 }}>▶ {msg.toolCall.tool}</span>
                {preview != null && <span style={{ color: 'var(--text-muted)', marginLeft: '8px' }}>{String(preview).slice(0, 80)}</span>}
              </div>
            );
          }
          return null;
        })}
      </div>
    </div>
  );
}
