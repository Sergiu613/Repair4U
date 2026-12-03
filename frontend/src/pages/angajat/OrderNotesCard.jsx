import { useState } from 'react';
import { updateOrderNotes } from '../../api/orders.js';
import { useToast } from '../../components/Toast/ToastContext.jsx';
import Button from '../../components/Button/Button.jsx';
import Textarea from '../../components/Form/Textarea.jsx';

export default function OrderNotesCard({ order, onSaved }) {
  const showToast = useToast();
  const saved = order.note_interne ?? '';
  const [notes, setNotes] = useState(saved);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const updated = await updateOrderNotes(order.id, notes);
      setNotes(updated.note_interne ?? '');
      onSaved(updated);
      showToast({ titlu: 'Note salvate', mesaj: `Notele comenzii #${order.id} au fost actualizate.` });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const changed = notes.trim() !== saved.trim();

  return (
    <form className="card" onSubmit={handleSubmit}>
      <div className="card__header">
        <h2 className="text-h3">Note interne</h2>
        <span className="text-small text-muted">Vizibile doar pentru angajați și administratori</span>
      </div>
      <Textarea
        label="Note"
        placeholder="ex. Clientul a fost sunat, piesa ajunge joi."
        value={notes}
        onChange={(e) => {
          setNotes(e.target.value);
          setError(null);
        }}
        error={error}
        disabled={saving}
      />
      <div>
        <Button type="submit" variant="secondary" loading={saving} disabled={!changed}>
          {saving ? 'Se salvează…' : 'Salvează notele'}
        </Button>
      </div>
    </form>
  );
}
