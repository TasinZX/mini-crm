import { STATUS_COLORS, STATUS_LABELS } from '../../lib/utils.js';

export function StatusBadge({ status }) {
  const c = STATUS_COLORS[status] || STATUS_COLORS.NEW;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${c.bg} ${c.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
      {STATUS_LABELS[status] || status}
    </span>
  );
}

export function Tag({ children, onRemove }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-600 border border-indigo-100">
      {children}
      {onRemove && (
        <button onClick={onRemove} className="hover:text-indigo-800 leading-none">×</button>
      )}
    </span>
  );
}

export default StatusBadge;
