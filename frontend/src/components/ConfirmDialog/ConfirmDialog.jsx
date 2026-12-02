import { useEffect } from 'react';
import Button from '../Button/Button.jsx';
import { InfoIcon, WarningIcon } from '../icons.jsx';
import '../Modal/Modal.css';
import './ConfirmDialog.css';

export default function ConfirmDialog({
  tip = 'neutru',
  titlu,
  children,
  confirmLabel = 'Confirmă',
  loading = false,
  onConfirm,
  onClose,
}) {
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const pericol = tip === 'pericol';

  return (
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title">
        <span className={`confirm-dialog__icon confirm-dialog__icon--${tip}`}>
          {pericol ? <WarningIcon size={20} /> : <InfoIcon size={20} />}
        </span>
        <h2 id="confirm-title" className="text-h2">
          {titlu}
        </h2>
        <p className="text-secondary">{children}</p>
        <div className="confirm-dialog__actions">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Anulează
          </Button>
          <Button variant={pericol ? 'danger' : 'primary'} onClick={onConfirm} loading={loading} autoFocus>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
