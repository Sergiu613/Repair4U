import { Link } from 'react-router-dom';
import { ChevronLeftIcon } from '../icons.jsx';
import './BackLink.css';

export default function BackLink({ to, children }) {
  return (
    <Link to={to} className="back-link">
      <ChevronLeftIcon />
      {children}
    </Link>
  );
}
