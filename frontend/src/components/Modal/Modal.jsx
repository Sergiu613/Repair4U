import { useEffect } from 'react';
import { CloseIcon } from '../icons.jsx';
import './Modal.css';

export default function Modal({ titlu, onClose, children, footer, as: Tag = 'div', ...rest }) {
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return (
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <Tag className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" {...rest}>
        <header className="modal__header">
          <h2 id="modal-title" className="text-h2">
            {titlu}
          </h2>
          <button type="button" className="modal__close" onClick={onClose} aria-label="Închide">
            <CloseIcon />
          </button>
        </header>
        <div className="modal__body">{children}</div>
        {footer && <footer className="modal__footer">{footer}</footer>}
      </Tag>
    </div>
  );
}
