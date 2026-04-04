import { useTokenStats } from '../hooks/useTokenStats.ts';

function fmt(n: number): string {
  return new Intl.NumberFormat('en-US').format(n);
}

function ago(date: Date): string {
  const mins = Math.floor((Date.now() - date.getTime()) / 60000);
  if (mins < 1) return 'just now';
  return `${mins}m ago`;
}

export default function TokenStatsBar() {
  const { stats, lastFetched, refresh } = useTokenStats();

  if (!stats) return null;

  return (
    <div className="stats-bar">
      <div className="stats-bar-item">
        <span className="stats-bar-label">TOKENS TODAY</span>
        <span className="stats-bar-value">↑ {fmt(stats.today.inputTokens)}</span>
        <span className="stats-bar-value">↓ {fmt(stats.today.outputTokens)}</span>
      </div>
      <span className="stats-bar-divider">|</span>
      <div className="stats-bar-item">
        <span className="stats-bar-label">RTK SAVINGS</span>
        <span className="stats-bar-value">
          {stats.rtk.percent != null ? `${stats.rtk.percent}%` : stats.rtk.raw}
        </span>
      </div>
      {lastFetched && (
        <>
          <span className="stats-bar-divider">|</span>
          <span className="stats-bar-item" style={{ color: 'var(--text-dim)' }}>
            updated {ago(lastFetched)}
          </span>
        </>
      )}
      <button className="stats-bar-refresh btn-ghost" onClick={() => void refresh()}>
        ↻ refresh
      </button>
    </div>
  );
}
