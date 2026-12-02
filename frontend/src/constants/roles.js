export const ROLE_LABELS = {
  admin: 'Administrator',
  angajat: 'Angajat',
  client: 'Client',
};

export const HOME_BY_ROLE = {
  admin: '/comenzi',
  angajat: '/comenzi',
  client: '/comenzile-mele',
};

export const NAV_BY_ROLE = {
  client: [{ to: '/comenzile-mele', label: 'Comenzile mele' }],
  angajat: [{ to: '/comenzi', label: 'Comenzi' }],
  admin: [
    { to: '/comenzi', label: 'Comenzi' },
    { to: '/utilizatori', label: 'Utilizatori' },
  ],
};
