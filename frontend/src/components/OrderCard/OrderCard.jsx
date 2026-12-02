import { isActive } from '../../constants/statuses.js';
import { formatDateLong, formatDevice } from '../../utils/format.js';
import Button from '../Button/Button.jsx';
import StatusBadge from '../StatusBadge/StatusBadge.jsx';
import Timeline from '../Timeline/Timeline.jsx';
import { ClockIcon } from '../icons.jsx';
import './OrderCard.css';

export default function OrderCard({ order, to }) {
  return (
    <article className="order-card">
      <div className="order-card__header">
        <div className="order-card__title">
          <h3 className="text-h3">{formatDevice(order)}</h3>
          <p className="text-small text-muted">
            Comanda #{order.id} · {order.tip_dispozitiv}
          </p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      {isActive(order.status) && <Timeline status={order.status} />}

      <div className="order-card__footer">
        <span className="order-card__updated">
          <ClockIcon />
          Ultima actualizare: {formatDateLong(order.udata)}
        </span>
        <Button variant="ghost" size="s" to={to}>
          Vezi detalii
        </Button>
      </div>
    </article>
  );
}
