import { BoxIcon } from '../icons.jsx';
import './EmptyState.css';

export default function EmptyState({ icon, titlu, children, action }) {
  return (
    <div className="empty-state">
      <span className="empty-state__icon">{icon ?? <BoxIcon size={28} />}</span>
      <p className="text-h3">{titlu}</p>
      {children && <p className="text-secondary empty-state__message">{children}</p>}
      {action && <div className="empty-state__action">{action}</div>}
    </div>
  );
}
