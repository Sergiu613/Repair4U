import { statusKey } from '../../constants/statuses.js';
import './StatusBadge.css';

export default function StatusBadge({ status, size = 'm' }) {
  return (
    <span className={`status-badge status-badge--${statusKey(status)} status-badge--${size}`}>
      <span className="status-badge__dot" />
      {status}
    </span>
  );
}
