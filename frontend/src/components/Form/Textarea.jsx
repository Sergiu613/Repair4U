import Field from './Field.jsx';

export default function Textarea({ label, error, disabled, id, className, rows = 4, ...rest }) {
  return (
    <Field label={label} error={error} disabled={disabled} id={id} className={className}>
      {(controlProps) => (
        <textarea className="field__control field__control--textarea" rows={rows} {...controlProps} {...rest} />
      )}
    </Field>
  );
}
