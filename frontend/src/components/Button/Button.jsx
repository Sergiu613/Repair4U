import { Link } from 'react-router-dom';
import './Button.css';

// variant: primary | secondary | danger | ghost, size: m | s
// cu "to" devine link, arata la fel
export default function Button({
  variant = 'primary',
  size = 'm',
  loading = false,
  block = false,
  icon,
  to,
  type = 'button',
  disabled,
  className = '',
  children,
  ...rest
}) {
  const classes = [
    'btn',
    `btn--${variant}`,
    `btn--${size}`,
    block && 'btn--block',
    loading && 'btn--loading',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      {loading ? <span className="btn__spinner" aria-hidden="true" /> : icon}
      {children}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={classes} {...rest}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {content}
    </button>
  );
}
