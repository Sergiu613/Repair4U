import { useState } from 'react';
import { createPart, updatePart } from '../../api/inventory.js';
import Banner from '../../components/Banner/Banner.jsx';
import Button from '../../components/Button/Button.jsx';
import Input from '../../components/Form/Input.jsx';
import Select from '../../components/Form/Select.jsx';
import Modal from '../../components/Modal/Modal.jsx';

function isCount(value) {
  return value !== '' && Number.isInteger(Number(value)) && Number(value) >= 0;
}

function validate(form) {
  const errors = {};
  if (!form.nume_piesa.trim()) errors.nume_piesa = 'Acest câmp este obligatoriu.';
  if (!form.id_categorie) errors.id_categorie = 'Alege o categorie.';
  if (!isCount(form.cantitate)) errors.cantitate = 'Introdu un număr întreg, 0 sau mai mare.';
  if (!isCount(form.limita_alerta)) errors.limita_alerta = 'Introdu un număr întreg, 0 sau mai mare.';
  return errors;
}

export default function PartFormModal({ part, categories, onClose, onSaved }) {
  const isNew = !part;
  const [form, setForm] = useState({
    nume_piesa: part?.nume_piesa ?? '',
    id_categorie: part ? String(part.id_categorie) : '',
    cantitate: part ? String(part.cantitate) : '',
    limita_alerta: part ? String(part.limita_alerta) : '2',
  });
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

    const data = {
      nume_piesa: form.nume_piesa.trim(),
      id_categorie: Number(form.id_categorie),
      cantitate: Number(form.cantitate),
      limita_alerta: Number(form.limita_alerta),
    };

    setSaving(true);
    try {
      const saved = isNew ? await createPart(data) : await updatePart(part.id, data);
      onSaved(saved, isNew);
    } catch (err) {
      setServerError(err.message);
      setSaving(false);
    }
  }

  const categoryOptions = categories.map((c) => ({ value: String(c.id), label: c.nume }));

  return (
    <Modal
      as="form"
      titlu={isNew ? 'Adaugă piesă nouă' : 'Editează piesa'}
      onClose={onClose}
      onSubmit={handleSubmit}
      noValidate
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Anulează
          </Button>
          <Button type="submit" loading={saving}>
            {saving ? 'Se salvează…' : isNew ? 'Adaugă piesa' : 'Salvează modificările'}
          </Button>
        </>
      }
    >
      {serverError && (
        <Banner tip="eroare" titlu="Piesa nu a fost salvată">
          {serverError}
        </Banner>
      )}
      {categories.length === 0 && (
        <Banner tip="avertisment" titlu="Nu există categorii">
          Creează mai întâi o categorie din pagina Categorii.
        </Banner>
      )}
      <Input label="Nume piesă" placeholder="ex. Display iPhone 12" autoFocus autoComplete="off" {...field('nume_piesa')} />
      <Select label="Categorie" placeholder="Selectează o categorie" options={categoryOptions} {...field('id_categorie')} />
      <Input label="Stoc (buc.)" type="number" min="0" step="1" {...field('cantitate')} />
      <Input label="Limită alertă (buc.)" type="number" min="0" step="1" {...field('limita_alerta')} />
      <p className="text-small text-muted">
        Piesa apare cu „Stoc redus” când stocul ajunge la limita de alertă sau sub ea.
      </p>
    </Modal>
  );
}
