import { Outlet } from 'react-router-dom';
import Logo from '../components/Logo/Logo.jsx';
import { CheckIcon } from '../components/icons.jsx';
import './AuthLayout.css';

const BENEFICII = [
  'Status comandă în timp real',
  'Alerte automate pentru stoc',
  'Acces separat pentru client, angajat și administrator',
];

export default function AuthLayout() {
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
            Gestionează comenzile, piesele și clienții dintr-un singur loc.
          </p>
          <ul className="auth-layout__benefits">
            {BENEFICII.map((b) => (
              <li key={b}>
                <span className="auth-layout__check">
                  <CheckIcon size={14} />
                </span>
                {b}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-small auth-layout__footer">
          © 2026 Repair4U · Service de reparații telefoane și calculatoare
        </p>
      </aside>

      <section className="auth-layout__form">
        <div className="auth-layout__card">
          <Outlet />
        </div>
      </section>
    </div>
  );
}
