export function parseDbDate(value) {
  if (!value) return null;
  const iso = value.includes('T') ? value : `${value.replace(' ', 'T')}Z`;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDateTime(value) {
  const date = parseDbDate(value);
  if (!date) return '—';
  return date.toLocaleString('ro-RO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateLong(value) {
  const date = parseDbDate(value);
  if (!date) return '—';
  const day = date.toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' });
  const time = date.toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' });
  return `${day}, ${time}`;
}

export function formatDevice(order) {
  return [order.marca, order.model].filter(Boolean).join(' ') || order.tip_dispozitiv;
}
