import './Logo.css';

export default function Logo({ theme = 'dark' }) {
  return (
    <span className={`logo logo--${theme}`}>
      <span className="logo__mark">R</span>
      <span className="logo__name">Repair4U</span>
    </span>
  );
}
