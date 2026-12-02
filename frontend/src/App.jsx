import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './layouts/AppLayout.jsx';
import AuthLayout from './layouts/AuthLayout.jsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import LoginPage from './pages/auth/LoginPage.jsx';
import RegisterPage from './pages/auth/RegisterPage.jsx';
import Placeholder from './pages/Placeholder.jsx';
import OrdersPage from './pages/angajat/OrdersPage.jsx';
import NewOrderPage from './pages/angajat/NewOrderPage.jsx';
import OrderDetailsPage from './pages/angajat/OrderDetailsPage.jsx';
import MyOrdersPage from './pages/client/MyOrdersPage.jsx';
import ClientOrderDetailsPage from './pages/client/ClientOrderDetailsPage.jsx';
import NotFoundPage from './pages/errors/NotFoundPage.jsx';
import { useAuth } from './context/AuthContext.jsx';
import { HOME_BY_ROLE } from './constants/roles.js';

function HomeRedirect() {
  const { user, ready } = useAuth();
  if (!ready) return null;
  return <Navigate to={user ? HOME_BY_ROLE[user.rol] : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />

      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/creare-cont" element={<RegisterPage />} />
      </Route>

      <Route element={<AppLayout />}>
        <Route element={<ProtectedRoute roles={['client']} />}>
          <Route path="/comenzile-mele" element={<MyOrdersPage />} />
          <Route path="/comenzile-mele/:id" element={<ClientOrderDetailsPage />} />
        </Route>

        <Route element={<ProtectedRoute roles={['angajat', 'admin']} />}>
          <Route path="/comenzi" element={<OrdersPage />} />
          <Route path="/comenzi/noua" element={<NewOrderPage />} />
          <Route path="/comenzi/:id" element={<OrderDetailsPage />} />
          <Route path="/inventar" element={<Placeholder title="Inventar" stage={6} />} />
        </Route>

        <Route element={<ProtectedRoute roles={['admin']} />}>
          <Route path="/panou" element={<Placeholder title="Panou administrator" stage={6} />} />
          <Route path="/categorii" element={<Placeholder title="Categorii" stage={6} />} />
          <Route path="/utilizatori" element={<Placeholder title="Utilizatori" stage={6} />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
