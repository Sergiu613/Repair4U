import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createOrder } from '../../api/orders.js';
import { useToast } from '../../components/Toast/ToastContext.jsx';
import BackLink from '../../components/BackLink/BackLink.jsx';
import Banner from '../../components/Banner/Banner.jsx';
import Button from '../../components/Button/Button.jsx';
import Input from '../../components/Form/Input.jsx';
import Select from '../../components/Form/Select.jsx';
import Textarea from '../../components/Form/Textarea.jsx';
import { formatDevice } from '../../utils/format.js';
import './NewOrderPage.css';

const DEVICE_TYPES = ['Smartphone', 'Tabletă', 'Laptop', 'PC', 'Altul'].map((t) => ({ value: t, label: t }));

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EMPTY = {
  nume_client: '',
  telefon_client: '',
  email_client: '',
  tip_dispozitiv: '',
  marca: '',
  model: '',
  descriere_problema: '',
};

function validate(form) {
  const errors = {};
  if (!form.nume_client.trim()) errors.nume_client = 'Introdu numele clientului.';
  if (form.telefon_client.replace(/\D/g, '').length !== 10) {
    errors.telefon_client = 'Introdu un număr de telefon valid (10 cifre).';
  }
  if (form.email_client.trim() && !EMAIL_REGEX.test(form.email_client.trim())) {
    errors.email_client = 'Adresa de email nu este validă.';
  }
  if (!form.tip_dispozitiv) errors.tip_dispozitiv = 'Alege tipul dispozitivului.';
  if (!form.marca.trim()) errors.marca = 'Acest câmp este obligatoriu.';
  if (!form.model.trim()) errors.model = 'Acest câmp este obligatoriu.';
  if (!form.descriere_problema.trim()) errors.descriere_problema = 'Descrie problema reclamată de client.';
  return errors;
}

export default function NewOrderPage() {
  const navigate = useNavigate();
  const showToast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [saving, setSaving] = useState(false);

  function field(name) {
    return {
      value: form[name],
      error: errors[name],
      disabled: saving,
      onChange: (e) => {
        setForm({ ...form, [name]: e.target.value });
        setErrors({ ...errors, [name]: undefined });
      },
    };
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError(null);

    const newErrors = validate(form);
    setErrors(newErrors);
    if (Object.keys(newErrors).length) return;

    setSaving(true);
    try {
      const order = await createOrder(form);
      showToast({
        titlu: `Comanda #${order.id} a fost creată`,
        mesaj: `${order.nume_client} · ${formatDevice(order)} · status „${order.status}”.`,
      });
      navigate('/comenzi');
    } catch (err) {
      setServerError(err.message);
      setSaving(false);
    }
  }

  const hasFieldErrors = Object.values(errors).some(Boolean);

  return (
    <form className="new-order" onSubmit={handleSubmit} noValidate>
      <BackLink to="/comenzi">Înapoi la comenzi</BackLink>

      <div className="page-header__title">
        <h1 className="text-h1">Comandă nouă</h1>
        <p className="text-secondary">
          Completează datele clientului și ale dispozitivului. ID-ul comenzii se generează automat la salvare.
        </p>
      </div>

      {(hasFieldErrors || serverError) && (
        <Banner tip="eroare" titlu="Comanda nu a fost salvată">
          {serverError ?? 'Completează corect câmpurile marcate cu roșu.'}
        </Banner>
      )}

      <section className="new-order__section">
        <h2 className="text-h3">Client</h2>
        <div className="new-order__fields">
          <Input label="Nume client" placeholder="ex. Andrei Popescu" autoComplete="off" {...field('nume_client')} />
          <Input label="Telefon" type="tel" placeholder="ex. 0745 210 334" autoComplete="off" {...field('telefon_client')} />
          <Input
            label="Email (opțional)"
            type="email"
            placeholder="ex. andrei.popescu@gmail.com"
            autoComplete="off"
            {...field('email_client')}
          />
        </div>
      </section>

      <hr className="new-order__separator" />

      <section className="new-order__section">
        <h2 className="text-h3">Dispozitiv</h2>
        <div className="new-order__fields">
          <Select
            label="Tip dispozitiv"
            placeholder="Selectează o opțiune"
            options={DEVICE_TYPES}
            required
            {...field('tip_dispozitiv')}
          />
          <Input label="Marcă" placeholder="ex. Samsung" {...field('marca')} />
          <Input label="Model" placeholder="ex. Galaxy S22" {...field('model')} />
        </div>
      </section>

      <hr className="new-order__separator" />

      <section className="new-order__section">
        <h2 className="text-h3">Problema</h2>
        <Textarea
          label="Descrierea problemei"
          placeholder="Ce problemă a semnalat clientul?"
          {...field('descriere_problema')}
        />
      </section>

      <div className="new-order__actions">
        <Button type="submit" loading={saving}>
          {saving ? 'Se salvează…' : 'Salvează comanda'}
        </Button>
        <Button variant="secondary" to="/comenzi">
          Anulează
        </Button>
      </div>
    </form>
  );
}
