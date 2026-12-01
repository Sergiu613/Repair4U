import Field from './Field.jsx';
import { SearchIcon } from '../icons.jsx';

export default function SearchInput({ label, error, disabled, id, className, placeholder = 'Caută', ...rest }) {
  return (
    <Field label={label} error={error} disabled={disabled} id={id} className={className}>
      {(controlProps) => (
        <div className="field__wrap">
          <SearchIcon className="field__icon field__icon--left" />
          <input
            type="search"
            className="field__control field__control--search"
            placeholder={placeholder}
            aria-label={label ? undefined : placeholder}
            {...controlProps}
            {...rest}
          />
        </div>
      )}
    </Field>
  );
}
