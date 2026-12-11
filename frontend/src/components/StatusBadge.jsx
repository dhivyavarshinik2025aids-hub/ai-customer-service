export function StatusBadge({ status }) {
  const normalized = (status || 'Open').toLowerCase().replace(/\s+/g, '-');
  return <span className={`badge badge-status-${normalized}`}>{status}</span>;
}

export function PriorityBadge({ priority }) {
  const normalized = (priority || 'Medium').toLowerCase();
  return <span className={`badge badge-priority-${normalized}`}>{priority}</span>;
}
