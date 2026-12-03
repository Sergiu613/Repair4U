import { useState } from 'react';
import { createUser } from '../../api/users.js';
import Banner from '../../components/Banner/Banner.jsx';
import Button from '../../components/Button/Button.jsx';
import Input from '../../components/Form/Input.jsx';
import Select from '../../components/Form/Select.jsx';
import Modal from '../../components/Modal/Modal.jsx';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ROLE_OPTIONS = [
  { value: 'angajat', label: 'Angajat' },
  { value: 'admin', label: 'Administrator' },
];

function validate(form) {
  const errors = {};
  if (!form.nume.trim()) errors.nume = 'Acest câmp este obligatoriu.';
  if (!form.email.trim()) errors.email = 'Acest câmp este obligatoriu.';
  else if (!EMAIL_REGEX.test(form.email.trim())) errors.email = 'Adresa de email nu este validă.';
  if (!form.parola) errors.parola = 'Acest câmp este obligatoriu.';
  else if (form.parola.length < 6) errors.parola = 'Parola trebuie să aibă cel puțin 6 caractere.';
  return errors;
}

export default function AddUserModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ nume: '', email: '', parola: '', rol: 'angajat' });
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
      const user = await createUser({ ...form, nume: form.nume.trim(), email: form.email.trim() });
      onCreated(user);
    } catch (err) {
      if (err.status === 409) setErrors({ email: 'Există deja un utilizator cu acest email.' });
      else setServerError(err.message);
      setSaving(false);
    }
  }

  return (
    <Modal
      as="form"
      titlu="Adaugă utilizator"
      onClose={onClose}
      onSubmit={handleSubmit}
      noValidate
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Anulează
          </Button>
          <Button type="submit" loading={saving}>
            {saving ? 'Se creează…' : 'Creează cont'}
          </Button>
        </>
      }
    >
      {serverError && (
        <Banner tip="eroare" titlu="Contul nu a putut fi creat">
          {serverError}
        </Banner>
      )}
      <Input label="Nume complet" placeholder="ex. Elena Vasilescu" autoFocus autoComplete="off" {...field('nume')} />
      <Input label="Email" type="email" placeholder="ex. elena@repair4u.ro" autoComplete="off" {...field('email')} />
      <Input label="Parolă temporară" autoComplete="new-password" {...field('parola')} />
      <Select label="Rol" options={ROLE_OPTIONS} {...field('rol')} />
      <p className="text-small text-muted">
        Contul este activ imediat. Comunică parola temporară noului utilizator.
      </p>
    </Modal>
  );
}
