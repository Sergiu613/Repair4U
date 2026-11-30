import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { HOME_BY_ROLE } from '../../constants/roles.js';
import Button from '../../components/Button/Button.jsx';

// versiune de test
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
        <Button key={u.rol} block onClick={() => intra(u)}>
          Intră ca {u.rol}
        </Button>
      ))}
      <p className="text-secondary" style={{ textAlign: 'center' }}>
        Nu ai cont? <Link to="/creare-cont">Creează un cont</Link>
      </p>
    </>
  );
}
