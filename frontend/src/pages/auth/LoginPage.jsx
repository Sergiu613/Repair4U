import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { HOME_BY_ROLE } from '../../constants/roles.js';

// versiune de test, formularul real cu api vine in etapa 3
const CONTURI_TEST = [
  { id: 3, nume: 'Andrei Popescu', rol: 'client' },
  { id: 2, nume: 'Damaris Melniciuc', rol: 'angajat' },
  { id: 1, nume: 'Sergiu Olar', rol: 'admin' },
];

export default function LoginPage() {
  const { loginAs } = useAuth();
  const navigate = useNavigate();

  function intra(user) {
    loginAs(user);
    navigate(HOME_BY_ROLE[user.rol]);
  }

  return (
    <>
      <div>
        <h1 className="text-h1">Autentificare</h1>
        <p className="text-secondary">Intră în contul tău Repair4U.</p>
      </div>
      <p className="text-small text-muted">Temporar: alege un rol ca să vezi paginile.</p>
      {CONTURI_TEST.map((u) => (
        <button key={u.rol} type="button" className="temp-button" onClick={() => intra(u)}>
          Intră ca {u.rol}
        </button>
      ))}
      <p className="text-secondary" style={{ textAlign: 'center' }}>
        Nu ai cont? <Link to="/creare-cont">Creează un cont</Link>
      </p>
    </>
  );
}
