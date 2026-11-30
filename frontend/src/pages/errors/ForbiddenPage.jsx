import ErrorPage from './ErrorPage.jsx';
import { LockIcon } from '../../components/icons.jsx';
import { HOME_BY_ROLE, ROLE_LABELS } from '../../constants/roles.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function ForbiddenPage() {
  const { user } = useAuth();
  const rol = ROLE_LABELS[user?.rol] ?? '';

  return (
    <ErrorPage
      code="403"
      icon={<LockIcon size={32} />}
      title="Acces interzis"
      message={`Rolul tău (${rol}) nu are acces la această pagină. Dacă ai nevoie de acces, contactează administratorul service-ului.`}
      action={{ to: HOME_BY_ROLE[user?.rol] ?? '/login', label: 'Înapoi la pagina principală' }}
    />
  );
}
