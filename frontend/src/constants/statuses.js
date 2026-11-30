// statusurile din CF-04, in ordine
// key e folosit pentru culorile din css (--color-status-<key>-bg)
export const STATUSES = [
  { value: 'Primită', key: 'primita' },
  { value: 'În diagnosticare', key: 'diagnosticare' },
  { value: 'În așteptare piese', key: 'asteptare' },
  { value: 'În reparație', key: 'reparatie' },
  { value: 'Finalizată', key: 'finalizata' },
  { value: 'Predată', key: 'predata' },
];

export const STATUS_VALUES = STATUSES.map((s) => s.value);

export function statusKey(value) {
  return STATUSES.find((s) => s.value === value)?.key ?? 'primita';
}

export function statusIndex(value) {
  return STATUS_VALUES.indexOf(value);
}

export function isActive(status) {
  return status !== 'Predată';
}
