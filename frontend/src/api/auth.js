import { api } from './client.js';

export function login(email, parola) {
  return api('/auth/login', { method: 'POST', body: { email, parola } });
}

export function register(nume, email, parola) {
  return api('/auth/register', { method: 'POST', body: { nume, email, parola } });
}

export function getMe() {
  return api('/auth/me');
}
