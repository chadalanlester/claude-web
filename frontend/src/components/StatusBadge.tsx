interface Props { status: 'running' | 'idle' | 'done'; }

export default function StatusBadge({ status }: Props) {
  const labels = { running: '● RUNNING', idle: '○ IDLE', done: '— DONE' };
  return <span className={`badge badge-${status}`}>{labels[status]}</span>;
}
