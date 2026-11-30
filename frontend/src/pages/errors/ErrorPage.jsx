import { Link } from 'react-router-dom';
import './ErrorPage.css';

export default function ErrorPage({ code, icon, title, message, action }) {
  return (
    <div className="error-page">
      <span className={`error-page__icon error-page__icon--${code}`}>{icon}</span>
      <p className="text-hero text-muted">{code}</p>
      <h1 className="text-h1">{title}</h1>
      <p className="text-large text-secondary error-page__message">{message}</p>
      {action && (
        <Link to={action.to} className="temp-button">
          {action.label}
        </Link>
      )}
    </div>
  );
}
