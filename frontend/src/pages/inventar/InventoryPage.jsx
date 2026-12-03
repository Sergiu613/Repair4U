import { useCallback, useEffect, useState } from 'react';
import { deletePart, getCategories, getParts } from '../../api/inventory.js';
import { useAuth } from '../../context/AuthContext.jsx';
import useAutoRefresh from '../../hooks/useAutoRefresh.js';
import { useToast } from '../../components/Toast/ToastContext.jsx';
import Banner from '../../components/Banner/Banner.jsx';
import Button from '../../components/Button/Button.jsx';
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog.jsx';
import EmptyState from '../../components/EmptyState/EmptyState.jsx';
import SearchInput from '../../components/Form/SearchInput.jsx';
import Select from '../../components/Form/Select.jsx';
import Pagination from '../../components/Pagination/Pagination.jsx';
import StockTag, { stockLevel } from '../../components/StockTag/StockTag.jsx';
import { SearchIcon } from '../../components/icons.jsx';
import PartFormModal from './PartFormModal.jsx';
import StockModal from './StockModal.jsx';
import '../../components/Table/Table.css';
import './InventoryPage.css';

const PER_PAGE = 8;

const ALERT_FILTER = [
  { value: '', label: 'Toate piesele' },
  { value: 'alerta', label: 'Stoc redus sau epuizat' },
  { value: 'epuizat', label: 'Doar stoc epuizat' },
];

function pieces(n) {
  return n === 1 ? '1 piesă' : `${n} piese`;
}

export default function InventoryPage() {
  const { user } = useAuth();
  const isAdmin = user?.rol === 'admin';
  const showToast = useToast();
  const [parts, setParts] = useState(null);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [categorie, setCategorie] = useState('');
  const [alerta, setAlerta] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const [stockEditing, setStockEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setError(null);
    Promise.all([getParts(), getCategories()])
      .then(([p, c]) => {
        setParts(p);
        setCategories(c);
      })
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useAutoRefresh(() => {
    getParts()
      .then(setParts)
      .catch(() => {});
  }, parts !== null && !error);

  const closeEdit = useCallback(() => setEditing(null), []);
  const closeStock = useCallback(() => setStockEditing(null), []);
  const closeDelete = useCallback(() => setDeleting(null), []);

  function handleSaved(part, isNew) {
    setEditing(null);
    setStockEditing(null);
    setParts((list) => (isNew ? [part, ...list] : list.map((p) => (p.id === part.id ? part : p))));
    showToast(
      isNew
        ? { titlu: 'Piesă adăugată', mesaj: `${part.nume_piesa} · ${part.cantitate} buc. în stoc.` }
        : { titlu: 'Piesă actualizată', mesaj: `${part.nume_piesa} · ${part.cantitate} buc. în stoc.` },
    );
  }

  async function handleDelete() {
    setBusy(true);
    try {
      await deletePart(deleting.id);
      setParts((list) => list.filter((p) => p.id !== deleting.id));
      showToast({ titlu: 'Piesă ștearsă', mesaj: `${deleting.nume_piesa} a fost scoasă din inventar.` });
    } catch (err) {
      showToast({ tip: 'eroare', titlu: 'Piesa nu a fost ștearsă', mesaj: err.message });
    } finally {
      setBusy(false);
      setDeleting(null);
    }
  }

  const query = search.trim().toLowerCase();
  const filtered = (parts ?? []).filter((p) => {
    const level = stockLevel(p);
    return (
      (!categorie || String(p.id_categorie) === categorie) &&
      (!alerta || (alerta === 'epuizat' ? level === 'epuizat' : level)) &&
      (!query || p.nume_piesa.toLowerCase().includes(query))
    );
  });
  const visible = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const lowCount = (parts ?? []).filter((p) => stockLevel(p) === 'redus').length;
  const outCount = (parts ?? []).filter((p) => stockLevel(p) === 'epuizat').length;
  const alertCount = lowCount + outCount;

  const categoryOptions = [
    { value: '', label: 'Toate categoriile' },
    ...categories.map((c) => ({ value: String(c.id), label: c.nume })),
  ];

  const columns = [
    { label: 'Piesă' },
    { label: 'Categorie', width: 170 },
    { label: 'Stoc', width: 110 },
    { label: 'Limită alertă', width: 130 },
    { label: 'Alertă', width: 160 },
    ...(isAdmin ? [{ label: 'Acțiuni', width: 330, align: 'right' }] : []),
  ];

  let subtitle = 'Se încarcă…';
  if (parts) {
    subtitle = isAdmin
      ? `${pieces(parts.length)} · ${alertCount} cu stoc redus`
      : `Doar vizualizare · ${pieces(parts.length)} · stocul este gestionat de administrator`;
  }

  function setFilter(setter) {
    return (e) => {
      setter(e.target.value);
      setPage(1);
    };
  }

  return (
    <>
      <div className="page-header">
        <div className="page-header__title">
          <h1 className="text-h1">Inventar</h1>
          <p className="text-secondary">{subtitle}</p>
        </div>
        {isAdmin && (
          <Button onClick={() => setEditing({})} disabled={!parts}>
            + Piesă nouă
          </Button>
        )}
      </div>

      {parts && alertCount > 0 && (
        <Banner
          tip="avertisment"
          titlu={`Stoc redus la ${pieces(alertCount)}`}
          action={
            alerta !== 'alerta' && (
              <Button
                variant="secondary"
                size="s"
                onClick={() => {
                  setAlerta('alerta');
                  setPage(1);
                }}
              >
                Arată doar aceste piese
              </Button>
            )
          }
        >
          {lowCount > 0 && `${pieces(lowCount)} ${lowCount === 1 ? 'are' : 'au'} stocul la limita de alertă`}
          {lowCount > 0 && outCount > 0 && ' și '}
          {outCount > 0 && `${pieces(outCount)} ${outCount === 1 ? 'este epuizată' : 'sunt epuizate'}`}.
        </Banner>
      )}

      <div className="inventory-filters">
        <SearchInput
          className="inventory-filters__search"
          label="Caută piesă"
          placeholder="Numele piesei"
          value={search}
          onChange={setFilter(setSearch)}
        />
        <Select
          className="inventory-filters__select"
          label="Categorie"
          options={categoryOptions}
          value={categorie}
          onChange={setFilter(setCategorie)}
        />
        <Select
          className="inventory-filters__select"
          label="Alertă"
          options={ALERT_FILTER}
          value={alerta}
          onChange={setFilter(setAlerta)}
        />
      </div>

      {error && (
        <Banner
          tip="eroare"
          titlu="Inventarul nu a putut fi încărcat"
          action={
            <Button variant="secondary" size="s" onClick={load}>
              Reîncearcă
            </Button>
          }
        >
          {error}
        </Banner>
      )}

      {parts && filtered.length === 0 && (
        <div className="table-wrap">
          {parts.length === 0 ? (
            <EmptyState
              titlu="Inventarul este gol"
              action={isAdmin && <Button onClick={() => setEditing({})}>+ Piesă nouă</Button>}
            >
              {isAdmin ? 'Adaugă prima piesă ca să poată fi folosită pe comenzi.' : 'Administratorul nu a adăugat încă piese.'}
            </EmptyState>
          ) : (
            <EmptyState icon={<SearchIcon size={28} />} titlu="Nicio piesă găsită">
              Încearcă alt nume, altă categorie sau alt filtru de alertă.
            </EmptyState>
          )}
        </div>
      )}

      {parts && filtered.length > 0 && (
        <>
          <div className="table-wrap">
            <table className="table">
              <colgroup>
                {columns.map((c) => (
                  <col key={c.label} style={c.width ? { width: c.width } : undefined} />
                ))}
              </colgroup>
              <thead>
                <tr>
                  {columns.map((c) => (
                    <th key={c.label} style={c.align ? { textAlign: c.align } : undefined}>
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((p) => {
                  const level = stockLevel(p);
                  return (
                    <tr key={p.id} className={level ? `inventory-row--${level}` : undefined}>
                      <td className="inventory-row__name" title={p.nume_piesa}>
                        {p.nume_piesa}
                      </td>
                      <td className="table__muted">{p.categorie}</td>
                      <td className="inventory-row__stock">{p.cantitate} buc.</td>
                      <td className="table__muted">{p.limita_alerta} buc.</td>
                      <td>
                        <StockTag part={p} />
                      </td>
                      {isAdmin && (
                        <td>
                          <div className="inventory-row__actions">
                            <Button variant="secondary" size="s" onClick={() => setStockEditing(p)}>
                              Modifică stoc
                            </Button>
                            <Button variant="ghost" size="s" onClick={() => setEditing(p)}>
                              Editează
                            </Button>
                            <Button variant="danger" size="s" onClick={() => setDeleting(p)}>
                              Șterge
                            </Button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination page={page} perPage={PER_PAGE} total={filtered.length} onChange={setPage} label="piese" />
        </>
      )}

      {editing && (
        <PartFormModal part={editing.id ? editing : null} categories={categories} onClose={closeEdit} onSaved={handleSaved} />
      )}
      {stockEditing && <StockModal part={stockEditing} onClose={closeStock} onSaved={handleSaved} />}
      {deleting && (
        <ConfirmDialog
          tip="pericol"
          titlu="Ștergi piesa din inventar?"
          confirmLabel="Șterge"
          loading={busy}
          onConfirm={handleDelete}
          onClose={closeDelete}
        >
          „{deleting.nume_piesa}” va fi scoasă din inventar. O piesă care a fost deja folosită pe o comandă nu poate fi
          ștearsă.
        </ConfirmDialog>
      )}
    </>
  );
}
