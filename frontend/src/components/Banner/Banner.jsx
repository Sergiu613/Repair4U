import { CheckIcon, CloseIcon, InfoIcon, WarningIcon } from '../icons.jsx';
import './Banner.css';

const ICONS = {
  eroare: CloseIcon,
  avertisment: WarningIcon,
  info: InfoIcon,
  succes: CheckIcon,
};

export default function Banner({ tip = 'info', titlu, children, action }) {
  const Icon = ICONS[tip];

  return (
    <div className={`banner banner--${tip}`} role={tip === 'eroare' ? 'alert' : 'status'}>
      <Icon size={20} className="banner__icon" />
      <div className="banner__text">
        {titlu && <p className="banner__title">{titlu}</p>}
        {children && <p className="banner__message">{children}</p>}
      </div>
      {action}
    </div>
  );
}
