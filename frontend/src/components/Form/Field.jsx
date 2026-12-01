import { useId } from 'react';
import { WarningIcon } from '../icons.jsx';
import './Form.css';


export default function Field({ label, error, disabled, id, className = '', children }) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const errorId = `${fieldId}-error`;

  const controlProps = {
    id: fieldId,
    disabled,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errorId : undefined,
  };

  return (
    <div className={`field${error ? ' field--error' : ''}${disabled ? ' field--disabled' : ''} ${className}`}>
      {label && (
        <label htmlFor={fieldId} className="field__label">
          {label}
        </label>
      )}
      {children(controlProps)}
      {error && (
        <p id={errorId} className="field__error">
          <WarningIcon size={14} />
          {error}
        </p>
      )}
    </div>
  );
}
