import { useState } from 'react';
import { updateUserRole } from '../../api/users.js';
import { ROLE_LABELS } from '../../constants/roles.js';
import Banner from '../../components/Banner/Banner.jsx';
import Button from '../../components/Button/Button.jsx';
import Select from '../../components/Form/Select.jsx';
import Modal from '../../components/Modal/Modal.jsx';
import '../../components/Card/Card.css';

const ROLE_OPTIONS = Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label }));

const ROLE_INFO = {
  admin: 'Administratorul are acces la Comenzi, Inventar, Categorii și Utilizatori: gestionează piesele și stocul, creează conturi, schimbă roluri și dezactivează conturi.',
  angajat: 'Angajatul are acces la Comenzi și Inventar: creează comenzi, le schimbă statusul și înregistrează piesele folosite. Inventarul îl poate doar vizualiza.',
  client: 'Clientul vede doar comenzile adăugate în contul lui, fără să le poată modifica.',
};

export default function ChangeRoleModal({ user, onClose, onChanged }) {
  const [rol, setRol] = useState(user.rol);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const updated = await updateUserRole(user.id, rol);
      onChanged(updated);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <Modal
      as="form"
      titlu="Modifică rol"
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Anulează
          </Button>
          <Button type="submit" loading={saving} disabled={rol === user.rol}>
            Salvează
          </Button>
        </>
      }
    >
      <dl className="data-row change-role__user">
        <div className="data-item">
          <dt>Utilizator</dt>
          <dd>{user.nume}</dd>
        </div>
        <div className="data-item">
          <dt>Email</dt>
          <dd>{user.email}</dd>
        </div>
        <div className="data-item">
          <dt>Rol curent</dt>
          <dd>{ROLE_LABELS[user.rol]}</dd>
        </div>
      </dl>

      <Select
        label="Rol nou"
        options={ROLE_OPTIONS}
        value={rol}
        onChange={(e) => setRol(e.target.value)}
        error={error}
        disabled={saving}
      />

      {rol !== user.rol && (
        <Banner tip="info" titlu="Ce se schimbă">
          {ROLE_INFO[rol]}
        </Banner>
      )}
    </Modal>
  );
}
