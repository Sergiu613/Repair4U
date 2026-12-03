import { Navigate, Outlet } from 'react-router-dom';
import Logo from '../components/Logo/Logo.jsx';
import { CheckIcon } from '../components/icons.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { HOME_BY_ROLE } from '../constants/roles.js';
import './AuthLayout.css';

export default function AuthLayout() {
  const { user, ready } = useAuth();

  if (!ready) return null;
  if (user) return <Navigate to={HOME_BY_ROLE[user.rol]} replace />;

  return (
    <div className="auth-layout">
      <aside className="auth-layout__hero">
        <Logo />
        <div className="auth-layout__message">
          <h1 className="text-hero">
            Reparații urmărite,
            <br />
            de la primire la predare.
          </h1>
          <p className="text-large auth-layout__subtitle">
            Gestionează comenzile și clienții dintr-un singur loc.
          </p>
          <p className="auth-layout__benefit">
            <span className="auth-layout__check">
              <CheckIcon size={14} />
            </span>
            Status comandă în timp real
          </p>
        </div>
      </aside>

      <section className="auth-layout__form">
        <div className="auth-layout__card">
          <Outlet />
        </div>
      </section>
    </div>
  );
}
