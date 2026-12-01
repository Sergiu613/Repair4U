import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import Button from '../../components/Button/Button.jsx';
import Input from '../../components/Form/Input.jsx';
import Banner from '../../components/Banner/Banner.jsx';
import './AuthPages.css';

const OBLIGATORIU = 'Acest câmp este obligatoriu.';

export default function LoginPage() {
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', parola: '' });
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

    const newErrors = {};
    if (!form.email.trim()) newErrors.email = OBLIGATORIU;
    if (!form.parola) newErrors.parola = OBLIGATORIU;
    setErrors(newErrors);
    if (Object.keys(newErrors).length) return;

    setLoading(true);
    try {
      await login(form.email.trim(), form.parola);
    } catch (err) {
      setServerError(err);
      setLoading(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <div className="auth-form__header">
        <h1 className="text-h1">Autentificare</h1>
        <p className="text-secondary">Intră în contul tău Repair4U.</p>
      </div>

      {serverError?.status === 401 && (
        <Banner tip="eroare" titlu="Email sau parolă incorectă">
          Verifică datele introduse și încearcă din nou.
        </Banner>
      )}
      {serverError?.status === 403 && (
        <Banner tip="avertisment" titlu="Cont dezactivat">
          Contul tău a fost dezactivat de administrator. Contactează service-ul pentru reactivare.
        </Banner>
      )}
      {serverError && serverError.status !== 401 && serverError.status !== 403 && (
        <Banner tip="eroare" titlu="Autentificarea a eșuat">
          {serverError.message}
        </Banner>
      )}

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
        autoComplete="current-password"
        value={form.parola}
        onChange={update('parola')}
        error={errors.parola}
        disabled={loading}
      />

      <Button type="submit" block loading={loading}>
        {loading ? 'Se autentifică…' : 'Autentificare'}
      </Button>

      <p className="auth-form__switch">
        Nu ai cont? <Link to="/creare-cont">Creează un cont</Link>
      </p>
    </form>
  );
}
