import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getOrders } from '../../api/orders.js';
import { STATUS_VALUES, isActive } from '../../constants/statuses.js';
import { formatDateTime, formatDevice } from '../../utils/format.js';
import useAutoRefresh from '../../hooks/useAutoRefresh.js';
import Button from '../../components/Button/Button.jsx';
import Banner from '../../components/Banner/Banner.jsx';
import SearchInput from '../../components/Form/SearchInput.jsx';
import Select from '../../components/Form/Select.jsx';
import StatusBadge from '../../components/StatusBadge/StatusBadge.jsx';
import EmptyState from '../../components/EmptyState/EmptyState.jsx';
import Pagination from '../../components/Pagination/Pagination.jsx';
import { ChevronRightIcon, SearchIcon } from '../../components/icons.jsx';
import '../../components/Table/Table.css';
import './OrdersPage.css';

const PER_PAGE = 8;

const STATUS_OPTIONS = [
  { value: '', label: 'Toate statusurile' },
  ...STATUS_VALUES.map((s) => ({ value: s, label: s })),
];

const COLUMNS = [
  { label: 'ID', width: 96 },
  { label: 'Client', width: 220 },
  { label: 'Dispozitiv', width: 240 },
  { label: 'Status', width: 220 },
  { label: 'Data creării', width: 180 },
  { label: 'Ultima actualizare' },
];

function SkeletonRows() {
  const widths = [44, 140, 150, 110, 120, 140];
  return Array.from({ length: PER_PAGE }, (_, i) => (
    <tr key={i}>
      {widths.map((w, j) => (
        <td key={j}>
          <span className={`skeleton-bar${j === 3 ? ' skeleton-bar--pill' : ''}`} style={{ width: w }} />
        </td>
      ))}
    </tr>
  ));
}

export default function OrdersPage() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError(null);

    const timer = setTimeout(() => {
      getOrders({ status, search: search.trim().replace(/^#/, '') })
        .then((data) => {
          if (ignore) return;
          setOrders(data);
          setPage(1);
        })
        .catch((err) => !ignore && setError(err.message))
        .finally(() => !ignore && setLoading(false));
    }, search ? 300 : 0);

    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [search, status, reload]);

  useAutoRefresh(() => {
    getOrders({ status, search: search.trim().replace(/^#/, '') })
      .then(setOrders)
      .catch(() => {});
  }, !loading && !error);

  const activeCount = orders.filter((o) => isActive(o.status)).length;
  const visible = orders.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const filtering = Boolean(search.trim() || status);

  return (
    <>
      <div className="page-header">
        <div className="page-header__title">
          <h1 className="text-h1">Comenzi de reparație</h1>
          <p className="text-secondary">
            {loading ? 'Se încarcă…' : `${orders.length} comenzi · ${activeCount} active`}
          </p>
        </div>
        <Button to="/comenzi/noua">+ Comandă nouă</Button>
      </div>

      <div className="orders-filters">
        <SearchInput
          className="orders-filters__search"
          label="Caută comandă sau client"
          placeholder="ID (#101) sau nume client"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select
          className="orders-filters__status"
          label="Filtru status"
          options={STATUS_OPTIONS}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        />
      </div>

      {error ? (
        <Banner
          tip="eroare"
          titlu="Comenzile nu au putut fi încărcate"
          action={
            <Button variant="secondary" size="s" onClick={() => setReload((n) => n + 1)}>
              Reîncearcă
            </Button>
          }
        >
          {error}
        </Banner>
      ) : !loading && orders.length === 0 ? (
        <div className="table-wrap">
          {filtering ? (
            <EmptyState icon={<SearchIcon size={28} />} titlu="Nicio comandă găsită">
              Încearcă alt termen de căutare sau alt status.
            </EmptyState>
          ) : (
            <EmptyState titlu="Nu există comenzi" action={<Button to="/comenzi/noua">+ Comandă nouă</Button>}>
              Comenzile înregistrate la service vor apărea aici.
            </EmptyState>
          )}
        </div>
      ) : (
        <>
          <div className="table-wrap">
            <table className="table">
              <colgroup>
                {COLUMNS.map((c) => (
                  <col key={c.label} style={c.width ? { width: c.width } : undefined} />
                ))}
              </colgroup>
              <thead>
                <tr>
                  {COLUMNS.map((c) => (
                    <th key={c.label}>{c.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <SkeletonRows />
                ) : (
                  visible.map((o) => (
                    <tr key={o.id} className="table__row--link" onClick={() => navigate(`/comenzi/${o.id}`)}>
                      <td>
                        <Link to={`/comenzi/${o.id}`} className="table__id" onClick={(e) => e.stopPropagation()}>
                          #{o.id}
                        </Link>
                      </td>
                      <td>{o.nume_client}</td>
                      <td>{formatDevice(o)}</td>
                      <td>
                        <StatusBadge status={o.status} />
                      </td>
                      <td className="table__muted">{formatDateTime(o.data)}</td>
                      <td>
                        <span className="table__last">
                          {formatDateTime(o.udata)}
                          <ChevronRightIcon />
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {!loading && <Pagination page={page} perPage={PER_PAGE} total={orders.length} onChange={setPage} />}
        </>
      )}
    </>
  );
}
