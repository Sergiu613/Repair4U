import Field from './Field.jsx';
import { ChevronDownIcon } from '../icons.jsx';

// options: [{ value, label }], placeholder apare ca prima optiune goala
export default function Select({ label, error, disabled, id, className, options = [], placeholder, ...rest }) {
  return (
    <Field label={label} error={error} disabled={disabled} id={id} className={className}>
      {(controlProps) => (
        <div className="field__wrap">
          <select className="field__control field__control--select" {...controlProps} {...rest}>
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDownIcon className="field__icon field__icon--right" />
        </div>
      )}
    </Field>
  );
}
