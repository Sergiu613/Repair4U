import { ROLE_LABELS } from '../../constants/roles.js';
import './UserBadges.css';

export function RoleBadge({ rol }) {
  return <span className={`user-badge user-badge--${rol}`}>{ROLE_LABELS[rol] ?? rol}</span>;
}

export function AccountBadge({ activ }) {
  return (
    <span className={`user-badge user-badge--${activ ? 'activ' : 'dezactivat'}`}>
      <span className="user-badge__dot" />
      {activ ? 'Activ' : 'Dezactivat'}
    </span>
  );
}
