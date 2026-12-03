import { createContext, useCallback, useContext, useState } from 'react';
import { CheckIcon, CloseIcon, WarningIcon } from '../icons.jsx';
import './Toast.css';

const ToastContext = createContext(null);
const DURATION = 5000;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ tip = 'succes', titlu, mesaj }) => {
      const id = Date.now() + Math.random();
      setToasts((list) => [...list, { id, tip, titlu, mesaj }]);
      setTimeout(() => dismiss(id), DURATION);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast--${t.tip}`} role={t.tip === 'eroare' ? 'alert' : 'status'}>
            <span className="toast__icon">
              {t.tip === 'eroare' ? <CloseIcon /> : t.tip === 'avertisment' ? <WarningIcon /> : <CheckIcon />}
            </span>
            <div className="toast__text">
              <p className="toast__title">{t.titlu}</p>
              {t.mesaj && <p className="text-small text-secondary">{t.mesaj}</p>}
            </div>
            <button type="button" className="toast__close" onClick={() => dismiss(t.id)} aria-label="Închide">
              <CloseIcon />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
