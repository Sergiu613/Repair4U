import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import Button from '../../components/Button/Button.jsx';
import Input from '../../components/Form/Input.jsx';
import Banner from '../../components/Banner/Banner.jsx';
import './AuthPages.css';

const OBLIGATORIU = 'Acest câmp este obligatoriu.';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(form) {
  const errors = {};
  if (!form.nume.trim()) errors.nume = OBLIGATORIU;

  if (!form.email.trim()) errors.email = OBLIGATORIU;
  else if (!EMAIL_REGEX.test(form.email.trim())) errors.email = 'Adresa de email nu este validă.';

  if (!form.parola) errors.parola = OBLIGATORIU;
  else if (form.parola.length < 6) errors.parola = 'Parola trebuie să aibă cel puțin 6 caractere.';

  if (!form.confirmare) errors.confirmare = OBLIGATORIU;
  else if (form.confirmare !== form.parola) errors.confirmare = 'Parolele nu coincid.';

  return errors;
}

export default function RegisterPage() {
  const { register } = useAuth();
  const [form, setForm] = useState({ nume: '', email: '', parola: '', confirmare: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [loading, setLoading] = useState(false);

  function update(field) {
    return (e) => {
      setForm({ ...form, [field]: e.target.value });
      setErrors({ ...errors, [field]: undefined });
    };
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError(null);

    const newErrors = validate(form);
    setErrors(newErrors);
    if (Object.keys(newErrors).length) return;

    setLoading(true);
    try {
      await register(form.nume.trim(), form.email.trim(), form.parola);
    } catch (err) {
      if (err.status === 409) setErrors({ email: 'Există deja un cont cu acest email.' });
      else setServerError(err.message);
      setLoading(false);
    }
  }

  const hasFieldErrors = Object.values(errors).some(Boolean);

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <div className="auth-form__header">
        <h1 className="text-h1">Creează cont</h1>
        <p className="text-secondary">Contul îți permite să urmărești comenzile tale de reparație.</p>
      </div>

      {(hasFieldErrors || serverError) && (
        <Banner tip="eroare" titlu="Contul nu a putut fi creat">
          {serverError ?? 'Corectează câmpurile marcate cu roșu.'}
        </Banner>
      )}

      <Input
        label="Nume complet"
        autoComplete="name"
        value={form.nume}
        onChange={update('nume')}
        error={errors.nume}
        disabled={loading}
      />
      <Input
        label="Email"
        type="email"
        autoComplete="email"
        value={form.email}
        onChange={update('email')}
        error={errors.email}
        disabled={loading}
      />
      <Input
        label="Parolă"
        type="password"
        autoComplete="new-password"
        value={form.parola}
        onChange={update('parola')}
        error={errors.parola}
        disabled={loading}
      />
      <Input
        label="Confirmă parola"
        type="password"
        autoComplete="new-password"
        value={form.confirmare}
        onChange={update('confirmare')}
        error={errors.confirmare}
        disabled={loading}
      />

      <Button type="submit" block loading={loading}>
        {loading ? 'Se creează contul…' : 'Creează cont'}
      </Button>

      <p className="auth-form__switch">
        Ai deja cont? <Link to="/login">Autentifică-te</Link>
      </p>
    </form>
  );
}
