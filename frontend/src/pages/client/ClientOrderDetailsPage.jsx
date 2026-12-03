import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getOrder } from '../../api/orders.js';
import { formatDateLong, formatDevice } from '../../utils/format.js';
import useAutoRefresh from '../../hooks/useAutoRefresh.js';
import { useToast } from '../../components/Toast/ToastContext.jsx';
import BackLink from '../../components/BackLink/BackLink.jsx';
import Banner from '../../components/Banner/Banner.jsx';
import Button from '../../components/Button/Button.jsx';
import EmptyState from '../../components/EmptyState/EmptyState.jsx';
import StatusBadge from '../../components/StatusBadge/StatusBadge.jsx';
import Timeline from '../../components/Timeline/Timeline.jsx';
import { SearchIcon } from '../../components/icons.jsx';
import '../../components/Card/Card.css';
import './ClientOrderDetailsPage.css';

const BACK = <BackLink to="/comenzile-mele">Înapoi la comenzile mele</BackLink>;

export default function ClientOrderDetailsPage() {
  const { id } = useParams();
  const showToast = useToast();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let ignore = false;
    setError(null);
    getOrder(id)
      .then((data) => !ignore && setOrder(data))
      .catch((err) => !ignore && setError(err));
    return () => {
      ignore = true;
    };
  }, [id, reload]);

  useAutoRefresh(() => {
    getOrder(id)
      .then((fresh) => {
        if (fresh.id !== order?.id) return;
        if (fresh.status !== order.status) {
          showToast({ titlu: 'Status actualizat', mesaj: `Comanda #${fresh.id} este acum „${fresh.status}”.` });
        }
        setOrder(fresh);
      })
      .catch(() => {});
  }, Boolean(order) && !error);

  if ([400, 403, 404].includes(error?.status)) {
    return (
      <>
        {BACK}
        <EmptyState
          icon={<SearchIcon size={28} />}
          titlu="Comanda nu a fost găsită"
          action={<Button to="/comenzile-mele">Mergi la comenzile mele</Button>}
        >
          Comanda #{id} nu există sau nu este asociată contului tău.
        </EmptyState>
      </>
    );
  }

  if (error) {
    return (
      <>
        {BACK}
        <Banner
          tip="eroare"
          titlu="Comanda nu a putut fi încărcată"
          action={
            <Button variant="secondary" size="s" onClick={() => setReload((n) => n + 1)}>
              Reîncearcă
            </Button>
          }
        >
          {error.message}
        </Banner>
      </>
    );
  }

  if (!order) {
    return (
      <>
        {BACK}
        <p className="text-secondary">Se încarcă comanda…</p>
      </>
    );
  }

  return (
    <>
      {BACK}

      <div className="page-header__title">
        <div className="client-order__title">
          <h1 className="text-h1">Comanda #{order.id}</h1>
          <StatusBadge status={order.status} size="l" />
        </div>
        <p className="text-secondary">
          {formatDevice(order)} · Creată pe {formatDateLong(order.data)} · Ultima actualizare:{' '}
          {formatDateLong(order.udata)}
        </p>
      </div>

      <section className="client-order__progress">
        <h2 className="text-h3">Progresul reparației</h2>
        <Timeline status={order.status} history={order.history} showDates />
      </section>

      <div className="client-order__details">
        <section className="card">
          <h2 className="text-h3">Dispozitiv</h2>
          <dl className="data-row">
            <div className="data-item">
              <dt>Tip</dt>
              <dd>{order.tip_dispozitiv}</dd>
            </div>
            <div className="data-item">
              <dt>Marcă</dt>
              <dd>{order.marca}</dd>
            </div>
            <div className="data-item">
              <dt>Model</dt>
              <dd>{order.model}</dd>
            </div>
          </dl>
        </section>

        <section className="card client-order__problem">
          <h2 className="text-h3">Problema descrisă</h2>
          <p className="text-secondary">{order.descriere_problema}</p>
        </section>
      </div>
    </>
  );
}
