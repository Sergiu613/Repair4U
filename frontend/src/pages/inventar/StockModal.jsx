import { useState } from 'react';
import { updatePart } from '../../api/inventory.js';
import Banner from '../../components/Banner/Banner.jsx';
import Button from '../../components/Button/Button.jsx';
import Input from '../../components/Form/Input.jsx';
import Modal from '../../components/Modal/Modal.jsx';
import '../../components/Card/Card.css';

export default function StockModal({ part, onClose, onSaved }) {
  const [value, setValue] = useState(String(part.cantitate));
  const [error, setError] = useState(null);
  const [serverError, setServerError] = useState(null);
  const [saving, setSaving] = useState(false);

  const qty = Number(value);
  const valid = value !== '' && Number.isInteger(qty) && qty >= 0;

  function change(next) {
    setValue(String(Math.max(0, next)));
    setError(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError(null);
    if (!valid) {
      setError('Introdu un număr întreg, 0 sau mai mare.');
      return;
    }

    setSaving(true);
    try {
      const saved = await updatePart(part.id, { cantitate: qty });
      onSaved(saved, false);
    } catch (err) {
      setServerError(err.message);
      setSaving(false);
    }
  }

  return (
    <Modal
      as="form"
      titlu="Modifică stoc"
      onClose={onClose}
      onSubmit={handleSubmit}
      noValidate
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Anulează
          </Button>
          <Button type="submit" loading={saving} disabled={valid && qty === part.cantitate}>
            {saving ? 'Se salvează…' : 'Salvează stocul'}
          </Button>
        </>
      }
    >
      {serverError && (
        <Banner tip="eroare" titlu="Stocul nu a fost salvat">
          {serverError}
        </Banner>
      )}

      <dl className="data-row stock-modal__part">
        <div className="data-item">
          <dt>Piesă</dt>
          <dd>{part.nume_piesa}</dd>
        </div>
        <div className="data-item">
          <dt>Stoc curent</dt>
          <dd>{part.cantitate} buc.</dd>
        </div>
        <div className="data-item">
          <dt>Limită alertă</dt>
          <dd>{part.limita_alerta} buc.</dd>
        </div>
      </dl>

      <label htmlFor="stoc-nou" className="field__label">
        Stoc nou (buc.)
      </label>
      <div className="stock-modal__stepper">
        <Button variant="secondary" onClick={() => change((valid ? qty : 0) - 1)} disabled={saving} aria-label="Scade">
          −
        </Button>
        <Input
          id="stoc-nou"
          type="number"
          min="0"
          step="1"
          autoFocus
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError(null);
          }}
          error={error}
          disabled={saving}
        />
        <Button variant="secondary" onClick={() => change((valid ? qty : 0) + 1)} disabled={saving} aria-label="Crește">
          +
        </Button>
      </div>

      {valid && (
        <p className="text-small text-secondary">
          Stoc după modificare: <strong>{qty} buc.</strong>
          {qty <= part.limita_alerta && ' · piesa va apărea cu stoc redus.'}
        </p>
      )}
    </Modal>
  );
}
