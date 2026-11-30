export const ROLES = {
  ADMIN: 'admin',
  ANGAJAT: 'angajat',
  CLIENT: 'client',
};

export const ROLE_LABELS = {
  admin: 'Administrator',
  angajat: 'Angajat',
  client: 'Client',
};

// unde ajunge fiecare dupa login
export const HOME_BY_ROLE = {
  admin: '/panou',
  angajat: '/comenzi',
  client: '/comenzile-mele',
};

export const NAV_BY_ROLE = {
  client: [{ to: '/comenzile-mele', label: 'Comenzile mele' }],
  angajat: [
    { to: '/comenzi', label: 'Comenzi' },
    { to: '/inventar', label: 'Inventar' },
  ],
  admin: [
    { to: '/panou', label: 'Panou' },
    { to: '/comenzi', label: 'Comenzi' },
    { to: '/inventar', label: 'Inventar' },
    { to: '/categorii', label: 'Categorii' },
    { to: '/utilizatori', label: 'Utilizatori' },
  ],
};
