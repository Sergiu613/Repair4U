import { useCallback, useEffect, useState } from 'react';
import { createCategory, deleteCategory, getCategories, getParts } from '../../api/inventory.js';
import { useToast } from '../../components/Toast/ToastContext.jsx';
import Banner from '../../components/Banner/Banner.jsx';
import Button from '../../components/Button/Button.jsx';
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog.jsx';
import EmptyState from '../../components/EmptyState/EmptyState.jsx';
import Input from '../../components/Form/Input.jsx';
import '../../components/Table/Table.css';
import './CategoriesPage.css';

export default function CategoriesPage() {
  const showToast = useToast();
  const [categories, setCategories] = useState(null);
  const [counts, setCounts] = useState({});
  const [error, setError] = useState(null);
  const [nume, setNume] = useState('');
  const [nameError, setNameError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setError(null);
    Promise.all([getCategories(), getParts()])
      .then(([cats, parts]) => {
        const byCategory = {};
        for (const p of parts) byCategory[p.id_categorie] = (byCategory[p.id_categorie] ?? 0) + 1;
        setCounts(byCategory);
        setCategories(cats);
      })
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const closeDelete = useCallback(() => setDeleting(null), []);

  async function handleAdd(e) {
    e.preventDefault();
    const trimmed = nume.trim();
    if (!trimmed) {
      setNameError('Introdu numele categoriei.');
      return;
    }

    setSaving(true);
    try {
      const created = await createCategory(trimmed);
      setCategories((list) => [...list, created].sort((a, b) => a.nume.localeCompare(b.nume, 'ro')));
      setNume('');
      showToast({ titlu: 'Categorie adăugată', mesaj: `„${created.nume}” poate fi folosită pentru piese noi.` });
    } catch (err) {
      setNameError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setBusy(true);
    try {
      await deleteCategory(deleting.id);
      setCategories((list) => list.filter((c) => c.id !== deleting.id));
      showToast({ titlu: 'Categorie ștearsă', mesaj: `„${deleting.nume}” a fost ștearsă.` });
    } catch (err) {
      showToast({ tip: 'eroare', titlu: 'Categoria nu a fost ștearsă', mesaj: err.message });
    } finally {
      setBusy(false);
      setDeleting(null);
    }
  }

  return (
    <>
      <div className="page-header">
        <div className="page-header__title">
          <h1 className="text-h1">Categorii</h1>
          <p className="text-secondary">
            {categories ? `${categories.length} categorii de piese` : 'Se încarcă…'}
          </p>
        </div>
      </div>

      <form className="categories-add" onSubmit={handleAdd} noValidate>
        <Input
          className="categories-add__input"
          label="Categorie nouă"
          placeholder="ex. Smartwatch"
          autoComplete="off"
          value={nume}
          onChange={(e) => {
            setNume(e.target.value);
            setNameError(null);
          }}
          error={nameError}
          disabled={saving}
        />
        <Button type="submit" loading={saving}>
          {saving ? 'Se adaugă…' : '+ Adaugă'}
        </Button>
      </form>

      {error && (
        <Banner
          tip="eroare"
          titlu="Categoriile nu au putut fi încărcate"
          action={
            <Button variant="secondary" size="s" onClick={load}>
              Reîncearcă
            </Button>
          }
        >
          {error}
        </Banner>
      )}

      {categories && categories.length === 0 && (
        <div className="table-wrap">
          <EmptyState titlu="Nu există categorii">Adaugă prima categorie ca să poți crea piese în inventar.</EmptyState>
        </div>
      )}

      {categories && categories.length > 0 && (
        <div className="table-wrap categories-table">
          <table className="table">
            <colgroup>
              <col />
              <col style={{ width: 160 }} />
              <col style={{ width: 140 }} />
            </colgroup>
            <thead>
              <tr>
                <th>Categorie</th>
                <th>Piese în inventar</th>
                <th style={{ textAlign: 'right' }}>Acțiuni</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => {
                const count = counts[c.id] ?? 0;
                return (
                  <tr key={c.id}>
                    <td className="table__id">{c.nume}</td>
                    <td className="table__muted">{count === 1 ? '1 piesă' : `${count} piese`}</td>
                    <td style={{ textAlign: 'right' }}>
                      <Button
                        variant="danger"
                        size="s"
                        onClick={() => setDeleting(c)}
                        disabled={count > 0}
                        title={count > 0 ? 'Categoria are piese în inventar' : undefined}
                      >
                        Șterge
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {deleting && (
        <ConfirmDialog
          tip="pericol"
          titlu="Ștergi categoria?"
          confirmLabel="Șterge"
          loading={busy}
          onConfirm={handleDelete}
          onClose={closeDelete}
        >
          Categoria „{deleting.nume}” nu are piese și va fi ștearsă definitiv.
        </ConfirmDialog>
      )}
    </>
  );
}
