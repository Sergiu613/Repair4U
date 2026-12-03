import { WarningIcon } from '../icons.jsx';
import './StockTag.css';

export function stockLevel(part) {
  if (part.cantitate === 0) return 'epuizat';
  if (part.cantitate <= part.limita_alerta) return 'redus';
  return null;
}

export default function StockTag({ part }) {
  const level = stockLevel(part);
  if (!level) return <span className="text-muted">—</span>;

  return (
    <span className={`stock-tag stock-tag--${level}`}>
      <WarningIcon size={12} />
      {level === 'epuizat' ? 'Stoc epuizat' : 'Stoc redus'}
    </span>
  );
}
