import { useCallback, useEffect, useState } from 'react';
import { getOrderParts } from '../../api/orders.js';
import { formatDateTime } from '../../utils/format.js';
import useAutoRefresh from '../../hooks/useAutoRefresh.js';
import { useToast } from '../../components/Toast/ToastContext.jsx';
import Banner from '../../components/Banner/Banner.jsx';
import Button from '../../components/Button/Button.jsx';
import AddPartModal from './AddPartModal.jsx';
import '../../components/Table/Table.css';

export default function OrderPartsCard({ orderId }) {
  const showToast = useToast();
  const [parts, setParts] = useState(null);
  const [error, setError] = useState(null);
  const [adding, setAdding] = useState(false);

  const load = useCallback(() => {
    setError(null);
    getOrderParts(orderId)
      .then(setParts)
      .catch((err) => setError(err.message));
  }, [orderId]);

  useEffect(() => {
    load();
  }, [load]);

  useAutoRefresh(() => {
    getOrderParts(orderId)
      .then(setParts)
      .catch(() => {});
  }, parts !== null && !error);

  const closeAdd = useCallback(() => setAdding(false), []);

  function handleAdded(result) {
    setAdding(false);
    load();
    showToast(
      result.stoc_redus
        ? {
            tip: 'avertisment',
            titlu: 'Piesă adăugată · stoc redus',
            mesaj: `${result.nume_piesa}: au mai rămas ${result.stoc_ramas} buc. în stoc.`,
          }
        : {
            titlu: 'Piesă adăugată',
            mesaj: `${result.cantitate_folosita} × ${result.nume_piesa} · ${result.stoc_ramas} buc. rămase în stoc.`,
          },
    );
  }

  return (
    <section className="card">
      <div className="card__header">
        <h2 className="text-h3">Piese folosite</h2>
        <Button variant="secondary" size="s" onClick={() => setAdding(true)}>
          + Adaugă piesă
        </Button>
      </div>

      {error && (
        <Banner
          tip="eroare"
          titlu="Piesele nu au putut fi încărcate"
          action={
            <Button variant="secondary" size="s" onClick={load}>
              Reîncearcă
            </Button>
          }
        >
          {error}
        </Banner>
      )}

      {parts && parts.length === 0 && (
        <p className="text-secondary">Nu a fost folosită nicio piesă pe această comandă.</p>
      )}

      {parts && parts.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <colgroup>
              <col />
              <col style={{ width: 100 }} />
              <col style={{ width: 180 }} />
              <col style={{ width: 160 }} />
            </colgroup>
            <thead>
              <tr>
                <th>Piesă</th>
                <th>Cantitate</th>
                <th>Adăugată de</th>
                <th>Data</th>
              </tr>
            </thead>
            <tbody>
              {parts.map((p) => (
                <tr key={p.id}>
                  <td className="table__id">{p.nume_piesa}</td>
                  <td>{p.cantitate} buc.</td>
                  <td className="table__muted">{p.added_by_nume ?? '—'}</td>
                  <td className="table__muted">{formatDateTime(p.added_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {adding && <AddPartModal orderId={orderId} onClose={closeAdd} onAdded={handleAdded} />}
    </section>
  );
}
