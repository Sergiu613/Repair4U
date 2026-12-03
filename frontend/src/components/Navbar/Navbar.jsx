import { NavLink, useNavigate } from 'react-router-dom';
import Logo from '../Logo/Logo.jsx';
import { LogoutIcon, UserIcon } from '../icons.jsx';
import { NAV_BY_ROLE, ROLE_LABELS } from '../../constants/roles.js';
import { useAuth } from '../../context/AuthContext.jsx';
import './Navbar.css';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const links = NAV_BY_ROLE[user?.rol] ?? [];

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <div className="navbar__left">
        <Logo />
        <nav className="navbar__links">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) => `navbar__link${isActive ? ' navbar__link--active' : ''}`}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
      </div>

      {user && (
        <div className="navbar__right">
          <span className="navbar__user">
            <UserIcon />
            {user.nume} · {ROLE_LABELS[user.rol]}
          </span>
          <button type="button" className="navbar__logout" onClick={handleLogout}>
            <LogoutIcon />
            Logout
          </button>
        </div>
      )}
    </header>
  );
}
