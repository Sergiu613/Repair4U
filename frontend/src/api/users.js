import { api } from './client.js';

export function getUsers() {
  return api('/users');
}

export function createUser(data) {
  return api('/users', { method: 'POST', body: data });
}

export function updateUserRole(id, rol) {
  return api(`/users/${id}/role`, { method: 'PATCH', body: { rol } });
}

export function updateUserStatus(id, activ) {
  return api(`/users/${id}/status`, { method: 'PATCH', body: { activ } });
}
