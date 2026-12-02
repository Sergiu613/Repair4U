import { useState } from 'react';
import { claimOrder } from '../../api/orders.js';
import Banner from '../../components/Banner/Banner.jsx';
import Button from '../../components/Button/Button.jsx';
import Input from '../../components/Form/Input.jsx';
import Modal from '../../components/Modal/Modal.jsx';

export default function AddOrderModal({ onClose, onAdded }) {
  const [orderId, setOrderId] = useState('');
  const [telefon, setTelefon] = useState('');
  const [errors, setErrors] = useState({});
  const [notFound, setNotFound] = useState(false);
  const [serverError, setServerError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setNotFound(false);
    setServerError(null);

    const id = orderId.trim().replace(/^#/, '');
    const newErrors = {};
    if (!/^\d+$/.test(id)) newErrors.orderId = 'Verifică ID-ul comenzii.';
    if (!telefon.trim()) newErrors.telefon = 'Verifică numărul de telefon.';
    setErrors(newErrors);
    if (Object.keys(newErrors).length) return;

    setSaving(true);
    try {
      const { order, message } = await claimOrder(Number(id), telefon.trim());
      onAdded(order, message);
    } catch (err) {
      if ([400, 404, 409].includes(err.status)) {
        setNotFound(true);
        setErrors({ orderId: 'Verifică ID-ul comenzii.', telefon: 'Verifică numărul de telefon.' });
      } else {
        setServerError(err.message);
      }
      setSaving(false);
    }
  }

  return (
    <Modal
      as="form"
      titlu="Adaugă o comandă"
      onClose={onClose}
      onSubmit={handleSubmit}
      noValidate
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Anulează
          </Button>
          <Button type="submit" loading={saving}>
            {saving ? 'Se caută…' : 'Adaugă comanda'}
          </Button>
        </>
      }
    >
      <p className="text-secondary">
        Introdu ID-ul comenzii și numărul de telefon lăsat la predarea dispozitivului. Le găsești pe bonul primit
        la service.
      </p>

      {notFound && (
        <Banner tip="eroare" titlu="Comanda nu a fost găsită">
          ID-ul sau numărul de telefon nu se potrivesc. Verifică datele de pe bon.
        </Banner>
      )}
      {serverError && (
        <Banner tip="eroare" titlu="Comanda nu a putut fi adăugată">
          {serverError}
        </Banner>
      )}

      <Input
        label="ID comandă"
        placeholder="ex. #101"
        autoFocus
        autoComplete="off"
        value={orderId}
        onChange={(e) => {
          setOrderId(e.target.value);
          setErrors({ ...errors, orderId: undefined });
        }}
        error={errors.orderId}
        disabled={saving}
      />
      <Input
        label="Telefon"
        type="tel"
        placeholder="ex. 0722 123 456"
        autoComplete="tel"
        value={telefon}
        onChange={(e) => {
          setTelefon(e.target.value);
          setErrors({ ...errors, telefon: undefined });
        }}
        error={errors.telefon}
        disabled={saving}
      />
    </Modal>
  );
}
