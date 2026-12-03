import { useEffect, useState } from 'react';
import { addOrderPart } from '../../api/orders.js';
import { getParts } from '../../api/inventory.js';
import Banner from '../../components/Banner/Banner.jsx';
import Button from '../../components/Button/Button.jsx';
import Input from '../../components/Form/Input.jsx';
import Select from '../../components/Form/Select.jsx';
import Modal from '../../components/Modal/Modal.jsx';

export default function AddPartModal({ orderId, onClose, onAdded }) {
  const [parts, setParts] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [partId, setPartId] = useState('');
  const [cantitate, setCantitate] = useState('1');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getParts()
      .then(setParts)
      .catch((err) => setLoadError(err.message));
  }, []);

  const part = parts?.find((p) => String(p.id) === partId);
  const qty = Number(cantitate);
  const validQty = Number.isInteger(qty) && qty > 0;
  const remaining = part && validQty ? part.cantitate - qty : null;

  const options = (parts ?? []).map((p) => ({
    value: String(p.id),
    label: `${p.nume_piesa} · ${p.cantitate} buc.`,
  }));

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError(null);

    const newErrors = {};
    if (!part) newErrors.part = 'Alege o piesă din inventar.';
    if (!validQty) newErrors.cantitate = 'Introdu o cantitate (număr întreg mai mare ca 0).';
    setErrors(newErrors);
    if (Object.keys(newErrors).length || remaining < 0) return;

    setSaving(true);
    try {
      const result = await addOrderPart(orderId, part.id, qty);
      onAdded(result);
    } catch (err) {
      setServerError(err.message);
      setSaving(false);
    }
  }

  return (
    <Modal
      as="form"
      titlu={`Adaugă piesă la comanda #${orderId}`}
      onClose={onClose}
      onSubmit={handleSubmit}
      noValidate
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Anulează
          </Button>
          <Button type="submit" loading={saving} disabled={!parts}>
            {saving ? 'Se adaugă…' : 'Adaugă piesa'}
          </Button>
        </>
      }
    >
      {loadError && (
        <Banner tip="eroare" titlu="Inventarul nu a putut fi încărcat">
          {loadError}
        </Banner>
      )}
      {serverError && (
        <Banner tip="eroare" titlu="Piesa nu a fost adăugată">
          {serverError}
        </Banner>
      )}

      <Select
        label="Piesă"
        placeholder={parts ? 'Selectează o piesă' : 'Se încarcă inventarul…'}
        options={options}
        value={partId}
        onChange={(e) => {
          setPartId(e.target.value);
          setErrors({});
        }}
        error={errors.part}
        disabled={saving || !parts}
        autoFocus
      />
      <Input
        label="Cantitate"
        type="number"
        min="1"
        step="1"
        value={cantitate}
        onChange={(e) => {
          setCantitate(e.target.value);
          setErrors({ ...errors, cantitate: undefined });
        }}
        error={errors.cantitate}
        disabled={saving}
      />

      {part && (
        <p className="text-small text-secondary">
          Stoc disponibil: {part.cantitate} buc. · Limită alertă: {part.limita_alerta} buc.
        </p>
      )}

      {part && remaining !== null && remaining < 0 && (
        <Banner tip="eroare" titlu="Stoc insuficient">
          Ai cerut {qty} buc., dar în stoc {part.cantitate === 1 ? 'este' : 'sunt'} {part.cantitate} buc. Redu cantitatea
          sau alege altă piesă.
        </Banner>
      )}
      {part && remaining !== null && remaining >= 0 && remaining <= part.limita_alerta && (
        <Banner tip="avertisment" titlu={remaining === 0 ? 'Stocul ajunge la 0' : 'Stocul ajunge sub limită'}>
          După adăugare rămân {remaining} buc. din „{part.nume_piesa}”. Anunță administratorul să comande piesa.
        </Banner>
      )}
    </Modal>
  );
}
