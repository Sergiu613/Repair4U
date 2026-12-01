import { formatDateTime } from '../../utils/format.js';
import StatusBadge from '../StatusBadge/StatusBadge.jsx';
import './StatusHistory.css';

export default function StatusHistory({ history, showAuthor = true }) {
  const entries = [...(history ?? [])].reverse();

  return (
    <ul className="status-history">
      {entries.map((h) => (
        <li key={h.id} className="status-history__item">
          <StatusBadge status={h.status} />
          <span className="status-history__author">
            {showAuthor && h.modified_by_nume ? `de ${h.modified_by_nume}` : ''}
          </span>
          <span className="status-history__date">{formatDateTime(h.modified_at)}</span>
        </li>
      ))}
    </ul>
  );
}
