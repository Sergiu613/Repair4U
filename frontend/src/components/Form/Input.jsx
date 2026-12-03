import Field from './Field.jsx';

export default function Input({ label, error, disabled, id, className, ...rest }) {
  return (
    <Field label={label} error={error} disabled={disabled} id={id} className={className}>
      {(controlProps) => <input className="field__control" {...controlProps} {...rest} />}
    </Field>
  );
}
