import { useCallback, useEffect, useState } from 'react';
import { getUsers, updateUserStatus } from '../../api/users.js';
import { ROLE_LABELS } from '../../constants/roles.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../components/Toast/ToastContext.jsx';
import Banner from '../../components/Banner/Banner.jsx';
import Button from '../../components/Button/Button.jsx';
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog.jsx';
import EmptyState from '../../components/EmptyState/EmptyState.jsx';
import SearchInput from '../../components/Form/SearchInput.jsx';
import Select from '../../components/Form/Select.jsx';
import Pagination from '../../components/Pagination/Pagination.jsx';
import { AccountBadge, RoleBadge } from '../../components/UserBadges/UserBadges.jsx';
import { SearchIcon } from '../../components/icons.jsx';
import AddUserModal from './AddUserModal.jsx';
import ChangeRoleModal from './ChangeRoleModal.jsx';
import '../../components/Table/Table.css';
import './UsersPage.css';

const PER_PAGE = 8;

const ROLE_FILTER = [
  { value: '', label: 'Toate rolurile' },
  ...Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label })),
];

const COLUMNS = [
  { label: 'Nume', width: 240 },
  { label: 'Email', width: 320 },
  { label: 'Rol', width: 170 },
  { label: 'Stare', width: 150 },
  { label: 'Acțiuni', align: 'right' },
];

export default function UsersPage() {
  const { user: me } = useAuth();
  const showToast = useToast();
  const [users, setUsers] = useState(null);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [rol, setRol] = useState('');
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [deactivating, setDeactivating] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(() => {
    setError(null);
    getUsers()
      .then(setUsers)
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const closeAdd = useCallback(() => setAdding(false), []);
  const closeRole = useCallback(() => setEditingRole(null), []);
  const closeDeactivate = useCallback(() => setDeactivating(null), []);

  function replaceUser(updated) {
    setUsers((list) => list.map((u) => (u.id === updated.id ? updated : u)));
  }

  function handleCreated(user) {
    setAdding(false);
    setUsers((list) => [...list, user]);
    showToast({ titlu: 'Cont creat', mesaj: `${user.nume} se poate autentifica cu rolul ${ROLE_LABELS[user.rol]}.` });
  }

  function handleRoleChanged(updated) {
    setEditingRole(null);
    replaceUser(updated);
    showToast({ titlu: 'Rol modificat', mesaj: `${updated.nume} are acum rolul ${ROLE_LABELS[updated.rol]}.` });
  }

  async function setActive(user, activ) {
    setBusyId(user.id);
    try {
      const updated = await updateUserStatus(user.id, activ);
      replaceUser(updated);
      setDeactivating(null);
      showToast(
        activ
          ? { titlu: 'Cont reactivat', mesaj: `${updated.nume} se poate autentifica din nou.` }
          : { titlu: 'Cont dezactivat', mesaj: `${updated.nume} nu se mai poate autentifica.` },
      );
    } catch (err) {
      showToast({ tip: 'eroare', titlu: 'Acțiunea nu a reușit', mesaj: err.message });
    } finally {
      setBusyId(null);
    }
  }

  const query = search.trim().toLowerCase();
  const filtered = (users ?? []).filter(
    (u) =>
      (!rol || u.rol === rol) &&
      (!query || u.nume.toLowerCase().includes(query) || u.email.toLowerCase().includes(query)),
  );
  const visible = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const activeCount = (users ?? []).filter((u) => u.activ).length;

  return (
    <>
      <div className="page-header">
        <div className="page-header__title">
          <h1 className="text-h1">Utilizatori</h1>
          <p className="text-secondary">
            {users
              ? `${users.length} conturi · ${activeCount} active · clienții își creează singuri contul`
              : 'Se încarcă…'}
          </p>
        </div>
        <Button onClick={() => setAdding(true)}>+ Utilizator</Button>
      </div>

      <div className="users-filters">
        <SearchInput
          className="users-filters__search"
          label="Caută utilizator"
          placeholder="Nume sau email"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <Select
          className="users-filters__role"
          label="Rol"
          options={ROLE_FILTER}
          value={rol}
          onChange={(e) => {
            setRol(e.target.value);
            setPage(1);
          }}
        />
      </div>

      {error && (
        <Banner
          tip="eroare"
          titlu="Utilizatorii nu au putut fi încărcați"
          action={
            <Button variant="secondary" size="s" onClick={load}>
              Reîncearcă
            </Button>
          }
        >
          {error}
        </Banner>
      )}

      {users && filtered.length === 0 && (
        <div className="table-wrap">
          <EmptyState icon={<SearchIcon size={28} />} titlu="Niciun utilizator găsit">
            Încearcă alt nume, alt email sau alt rol.
          </EmptyState>
        </div>
      )}

      {users && filtered.length > 0 && (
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
                    <th key={c.label} style={c.align ? { textAlign: c.align } : undefined}>
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((u) => {
                  const isMe = u.id === me?.id;
                  return (
                    <tr key={u.id} className={u.activ ? undefined : 'users-row--inactive'}>
                      <td className="users-row__name">
                        {u.nume}
                        {isMe && <span className="text-muted"> (tu)</span>}
                      </td>
                      <td className="table__muted">{u.email}</td>
                      <td>
                        <RoleBadge rol={u.rol} />
                      </td>
                      <td>
                        <AccountBadge activ={u.activ} />
                      </td>
                      <td>
                        <div className="users-row__actions">
                          <Button variant="secondary" size="s" onClick={() => setEditingRole(u)} disabled={isMe}>
                            Modifică rol
                          </Button>
                          {u.activ ? (
                            <Button variant="danger" size="s" onClick={() => setDeactivating(u)} disabled={isMe}>
                              Dezactivează
                            </Button>
                          ) : (
                            <Button
                              variant="secondary"
                              size="s"
                              onClick={() => setActive(u, 1)}
                              loading={busyId === u.id}
                            >
                              Reactivează
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination page={page} perPage={PER_PAGE} total={filtered.length} onChange={setPage} label="utilizatori" />
        </>
      )}

      {adding && <AddUserModal onClose={closeAdd} onCreated={handleCreated} />}
      {editingRole && <ChangeRoleModal user={editingRole} onClose={closeRole} onChanged={handleRoleChanged} />}
      {deactivating && (
        <ConfirmDialog
          tip="pericol"
          titlu="Dezactivezi contul?"
          confirmLabel="Dezactivează"
          loading={busyId === deactivating.id}
          onConfirm={() => setActive(deactivating, 0)}
          onClose={closeDeactivate}
        >
          {deactivating.nume} nu se va mai putea autentifica. Comenzile rămân în sistem, iar contul poate fi
          reactivat oricând.
        </ConfirmDialog>
      )}
    </>
  );
}
