import ErrorPage from './ErrorPage.jsx';
import { SearchIcon } from '../../components/icons.jsx';
import { HOME_BY_ROLE } from '../../constants/roles.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function NotFoundPage() {
  const { user } = useAuth();

  return (
    <ErrorPage
      code="404"
      icon={<SearchIcon size={32} />}
      title="Pagina nu există"
      message="Adresa accesată nu corespunde niciunei pagini din Repair4U. Verifică linkul sau revino la pagina principală."
      action={{ to: HOME_BY_ROLE[user?.rol] ?? '/login', label: 'Mergi la pagina principală' }}
    />
  );
}
