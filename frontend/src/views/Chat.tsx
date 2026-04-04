import { useParams, useNavigate } from 'react-router-dom';
import { useSession } from '../hooks/useSession.ts';
import TerminalOutput from '../components/TerminalOutput.tsx';
import PromptInput from '../components/PromptInput.tsx';

export default function Chat() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { lines, connState, sendPrompt } = useSession(id!);

  const isDone = connState === 'done';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 16px', borderBottom: '1px solid var(--border)', background: 'var(--bg-surface)' }}>
        <button onClick={() => navigate('/sessions')} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '1rem', cursor: 'pointer' }}>←</button>
        <span style={{ fontWeight: 700, fontSize: '0.85rem', letterSpacing: '0.05em' }}>
          SESSION · {id?.slice(0, 8)}
        </span>
        <span style={{ fontSize: '0.75rem', color: isDone ? 'var(--text-dim)' : connState === 'connected' ? 'var(--accent-green)' : 'var(--accent-amber)' }}>
          {connState.toUpperCase()}
        </span>
      </div>
      <TerminalOutput lines={lines} />
      <PromptInput onSend={sendPrompt} disabled={isDone} />
    </div>
  );
}
