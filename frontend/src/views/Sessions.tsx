import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSessionList } from '../hooks/useSessionList.ts';
import SessionCard from '../components/SessionCard.tsx';
import { api } from '../api/client.ts';

export default function Sessions() {
  const { sessions, refresh } = useSessionList(2000);
  const [newCwd, setNewCwd] = useState('');
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newCwd.trim()) return;
    setCreating(true);
    try {
      const session = await api.sessions.create(newCwd.trim());
      setNewCwd('');
      navigate(`/sessions/${session.id}`);
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="page">
      <div className="page-title">SESSIONS</div>

      <form onSubmit={handleCreate} style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
        <input
          value={newCwd}
          onChange={(e) => setNewCwd(e.target.value)}
          placeholder="Working directory (e.g. ~/Projects/myapp)"
          style={{
            flex: 1,
            background: 'var(--bg-elevated)',
            border: '2px solid var(--border)',
            color: 'var(--text)',
            padding: '8px 12px',
          }}
        />
        <button type="submit" className="btn" disabled={creating}>
          {creating ? 'STARTING...' : '+ NEW SESSION'}
        </button>
      </form>

      {sessions.length === 0 ? (
        <p style={{ color: 'var(--text-muted)' }}>No active sessions.</p>
      ) : (
        sessions.map((s) => (
          <SessionCard key={s.id} session={s} onKilled={refresh} />
        ))
      )}
    </div>
  );
}
