import { STATUS_VALUES, statusIndex } from '../../constants/statuses.js';
import { formatDateTime } from '../../utils/format.js';
import { CheckIcon } from '../icons.jsx';
import './Timeline.css';

function lastDateFor(history, status) {
  const entries = (history ?? []).filter((h) => h.status === status);
  return entries.length ? entries[entries.length - 1].modified_at : null;
}

export default function Timeline({ status, history, showDates = false }) {
  const current = statusIndex(status);
  const progress = current <= 0 ? 0 : current / (STATUS_VALUES.length - 1);

  return (
    <ol className="timeline" style={{ '--progress': progress }}>
      {STATUS_VALUES.map((s, i) => {
        const state = i < current ? 'trecut' : i === current ? 'curent' : 'viitor';
        const date = i <= current ? lastDateFor(history, s) : null;
        return (
          <li key={s} className={`timeline__step timeline__step--${state}`} aria-current={state === 'curent' ? 'step' : undefined}>
            <span className="timeline__indicator">
              {state === 'trecut' && <CheckIcon size={14} />}
              {state === 'curent' && <span className="timeline__dot" />}
            </span>
            <span className="timeline__label">{s}</span>
            {showDates && <span className="timeline__date">{date ? formatDateTime(date) : '—'}</span>}
          </li>
        );
      })}
    </ol>
  );
}
