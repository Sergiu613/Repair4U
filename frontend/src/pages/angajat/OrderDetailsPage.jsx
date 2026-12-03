import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getOrder, updateOrderStatus } from '../../api/orders.js';
import { STATUS_VALUES } from '../../constants/statuses.js';
import { formatDateTime } from '../../utils/format.js';
import useAutoRefresh from '../../hooks/useAutoRefresh.js';
import { useToast } from '../../components/Toast/ToastContext.jsx';
import BackLink from '../../components/BackLink/BackLink.jsx';
import Banner from '../../components/Banner/Banner.jsx';
import Button from '../../components/Button/Button.jsx';
import EmptyState from '../../components/EmptyState/EmptyState.jsx';
import Select from '../../components/Form/Select.jsx';
import StatusBadge from '../../components/StatusBadge/StatusBadge.jsx';
import StatusHistory from '../../components/StatusHistory/StatusHistory.jsx';
import Timeline from '../../components/Timeline/Timeline.jsx';
import { SearchIcon } from '../../components/icons.jsx';
import OrderNotesCard from './OrderNotesCard.jsx';
import OrderPartsCard from './OrderPartsCard.jsx';
import '../../components/Card/Card.css';
import './OrderDetailsPage.css';

const STATUS_OPTIONS = STATUS_VALUES.map((s) => ({ value: s, label: s }));

export default function OrderDetailsPage() {
  const { id } = useParams();
  const showToast = useToast();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);
  const [reload, setReload] = useState(0);
  const [newStatus, setNewStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);

  useEffect(() => {
    let ignore = false;
    setError(null);
    getOrder(id)
      .then((data) => {
        if (ignore) return;
        setOrder(data);
        setNewStatus(data.status);
      })
      .catch((err) => !ignore && setError(err));
    return () => {
      ignore = true;
    };
  }, [id, reload]);

  useAutoRefresh(() => {
    getOrder(id)
      .then((fresh) => {
        if (fresh.id !== order?.id || saving) return;
        if (newStatus === order.status) setNewStatus(fresh.status);
        setOrder(fresh);
      })
      .catch(() => {});
  }, Boolean(order) && !error);

  async function handleStatusSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    try {
      const updated = await updateOrderStatus(order.id, newStatus);
      setOrder(updated);
      showToast({
        titlu: 'Status actualizat',
        mesaj: `Comanda #${updated.id} este acum „${updated.status}”.`,
      });
    } catch (err) {
      setSaveError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (error?.status === 404 || error?.status === 400) {
    return (
      <>
        <BackLink to="/comenzi">Înapoi la comenzi</BackLink>
        <EmptyState
          icon={<SearchIcon size={28} />}
          titlu="Comanda nu a fost găsită"
          action={<Button to="/comenzi">Mergi la comenzi</Button>}
        >
          Nu există nicio comandă cu ID-ul #{id}.
        </EmptyState>
      </>
    );
  }

  if (error) {
    return (
      <>
        <BackLink to="/comenzi">Înapoi la comenzi</BackLink>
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
        <BackLink to="/comenzi">Înapoi la comenzi</BackLink>
        <p className="text-secondary">Se încarcă comanda…</p>
      </>
    );
  }

  const createdBy = order.history?.[0]?.modified_by_nume;

  return (
    <>
      <BackLink to="/comenzi">Înapoi la comenzi</BackLink>

      <div className="page-header__title">
        <div className="order-title">
          <h1 className="text-h1">Comanda #{order.id}</h1>
          <StatusBadge status={order.status} size="l" />
        </div>
        <p className="text-secondary">
          Creată pe {formatDateTime(order.data)}
          {createdBy ? ` de ${createdBy}` : ''} · Ultima actualizare: {formatDateTime(order.udata)}
        </p>
      </div>

      <div className="order-progress">
        <Timeline status={order.status} history={order.history} />
      </div>

      <div className="order-columns">
        <div className="order-columns__main">
          <section className="card">
            <h2 className="text-h3">Client</h2>
            <dl className="data-row">
              <div className="data-item">
                <dt>Nume</dt>
                <dd>{order.nume_client}</dd>
              </div>
              <div className="data-item">
                <dt>Telefon</dt>
                <dd>{order.telefon_client}</dd>
              </div>
              <div className="data-item">
                <dt>Email</dt>
                <dd>{order.email_client || '—'}</dd>
              </div>
              <div className="data-item">
                <dt>Cont client</dt>
                <dd>{order.id_client ? 'Asociat' : 'Neasociat încă'}</dd>
              </div>
            </dl>
          </section>

          <section className="card">
            <h2 className="text-h3">Dispozitiv și problemă</h2>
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
            <dl className="data-item">
              <dt>Problema descrisă</dt>
              <dd>{order.descriere_problema}</dd>
            </dl>
          </section>

          <OrderPartsCard orderId={order.id} />

          <OrderNotesCard key={order.id} order={order} onSaved={(updated) => setOrder({ ...order, ...updated })} />
        </div>

        <div className="order-columns__side">
          <form className="card" onSubmit={handleStatusSubmit}>
            <h2 className="text-h3">Status</h2>
            <Select
              label="Schimbă statusul"
              options={STATUS_OPTIONS}
              value={newStatus}
              onChange={(e) => {
                setNewStatus(e.target.value);
                setSaveError(null);
              }}
              error={saveError}
              disabled={saving}
            />
            <Button type="submit" block loading={saving} disabled={newStatus === order.status}>
              {saving ? 'Se actualizează…' : 'Actualizează status'}
            </Button>
          </form>

          <section className="card order-history">
            <h2 className="text-h3">Istoric statusuri</h2>
            <StatusHistory history={order.history} />
          </section>
        </div>
      </div>
    </>
  );
}
