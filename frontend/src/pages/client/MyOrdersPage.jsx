import { useCallback, useEffect, useState } from 'react';
import { getMyOrders } from '../../api/orders.js';
import { isActive } from '../../constants/statuses.js';
import { formatDevice } from '../../utils/format.js';
import useAutoRefresh from '../../hooks/useAutoRefresh.js';
import { useToast } from '../../components/Toast/ToastContext.jsx';
import Banner from '../../components/Banner/Banner.jsx';
import Button from '../../components/Button/Button.jsx';
import EmptyState from '../../components/EmptyState/EmptyState.jsx';
import SearchInput from '../../components/Form/SearchInput.jsx';
import OrderCard from '../../components/OrderCard/OrderCard.jsx';
import { SearchIcon } from '../../components/icons.jsx';
import AddOrderModal from './AddOrderModal.jsx';
import './MyOrdersPage.css';

function OrderSection({ titlu, orders }) {
  if (!orders.length) return null;
  return (
    <section className="my-orders__section">
      <h2 className="text-h3">
        {titlu} ({orders.length})
      </h2>
      {orders.map((o) => (
        <OrderCard key={o.id} order={o} to={`/comenzile-mele/${o.id}`} />
      ))}
    </section>
  );
}

export default function MyOrdersPage() {
  const showToast = useToast();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const load = useCallback(() => {
    setError(null);
    getMyOrders()
      .then(setOrders)
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useAutoRefresh(() => {
    getMyOrders()
      .then((fresh) => {
        for (const o of fresh) {
          const old = orders?.find((x) => x.id === o.id);
          if (old && old.status !== o.status) {
            showToast({ titlu: `Comanda #${o.id} a fost actualizată`, mesaj: `Status nou: „${o.status}”.` });
          }
        }
        setOrders(fresh);
      })
      .catch(() => {});
  }, orders !== null && !error);

  const closeModal = useCallback(() => setModalOpen(false), []);

  function handleAdded(order, message) {
    setModalOpen(false);
    const already = orders?.some((o) => o.id === order.id);
    showToast(
      already
        ? { tip: 'succes', titlu: `Comanda #${order.id} e deja în lista ta`, mesaj: message }
        : {
            titlu: `Comanda #${order.id} a fost adăugată`,
            mesaj: `${formatDevice(order)} · status „${order.status}”.`,
          },
    );
    load();
  }

  const query = search.trim().replace(/^#/, '');
  const filtered = (orders ?? []).filter((o) => !query || String(o.id).includes(query));
  const active = filtered.filter((o) => isActive(o.status));
  const delivered = filtered.filter((o) => !isActive(o.status));

  return (
    <>
      <div className="page-header">
        <div className="page-header__title">
          <h1 className="text-h1">Comenzile mele</h1>
          <p className="text-secondary">Urmărește stadiul reparațiilor tale.</p>
        </div>
        <Button onClick={() => setModalOpen(true)}>+ Adaugă comandă</Button>
      </div>

      {error && (
        <Banner
          tip="eroare"
          titlu="Comenzile nu au putut fi încărcate"
          action={
            <Button variant="secondary" size="s" onClick={load}>
              Reîncearcă
            </Button>
          }
        >
          {error}
        </Banner>
      )}

      {!error && orders === null && <p className="text-secondary">Se încarcă comenzile…</p>}

      {orders?.length === 0 && (
        <div className="my-orders__empty">
          <EmptyState
            titlu="Nu ai nicio comandă"
            action={<Button onClick={() => setModalOpen(true)}>+ Adaugă comandă</Button>}
          >
            Adaugă ID-ul comenzii primit la service pentru a urmări reparația.
          </EmptyState>
        </div>
      )}

      {orders?.length > 0 && (
        <>
          <SearchInput
            className="my-orders__search"
            label="Caută după ID"
            placeholder="ex. #101"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          {filtered.length === 0 ? (
            <EmptyState icon={<SearchIcon size={28} />} titlu="Nicio comandă găsită">
              Nu ai nicio comandă cu ID-ul #{query}.
            </EmptyState>
          ) : (
            <>
              <OrderSection titlu="Comenzi active" orders={active} />
              <OrderSection titlu="Comenzi predate" orders={delivered} />
            </>
          )}
        </>
      )}

      {modalOpen && <AddOrderModal onClose={closeModal} onAdded={handleAdded} />}
    </>
  );
}
