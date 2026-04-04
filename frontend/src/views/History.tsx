import { useHistoryList } from '../hooks/useHistory.ts';
import HistoryEntryComponent from '../components/HistoryEntry.tsx';

export default function History() {
  const entries = useHistoryList();

  return (
    <div className="page">
      <div className="page-title">HISTORY</div>
      {entries.length === 0 ? (
        <p style={{ color: 'var(--text-muted)' }}>No past sessions yet.</p>
      ) : (
        entries.map((e) => <HistoryEntryComponent key={e.id} entry={e} />)
      )}
    </div>
  );
}
