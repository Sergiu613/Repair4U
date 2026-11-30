import Button from '../../components/Button/Button.jsx';
import './ErrorPage.css';

export default function ErrorPage({ code, icon, title, message, action }) {
  return (
    <div className="error-page">
      <span className={`error-page__icon error-page__icon--${code}`}>{icon}</span>
      <p className="text-hero text-muted">{code}</p>
      <h1 className="text-h1">{title}</h1>
      <p className="text-large text-secondary error-page__message">{message}</p>
      {action && (
        <Button to={action.to}>{action.label}</Button>
      )}
    </div>
  );
}
