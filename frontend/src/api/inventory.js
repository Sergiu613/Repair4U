import { api } from './client.js';

export function getParts() {
  return api('/inventory');
}

export function createPart(data) {
  return api('/inventory', { method: 'POST', body: data });
}

export function updatePart(id, data) {
  return api(`/inventory/${id}`, { method: 'PUT', body: data });
}

export function deletePart(id) {
  return api(`/inventory/${id}`, { method: 'DELETE' });
}

export function getCategories() {
  return api('/inventory/categories');
}

export function createCategory(nume) {
  return api('/inventory/categories', { method: 'POST', body: { nume } });
}

export function deleteCategory(id) {
  return api(`/inventory/categories/${id}`, { method: 'DELETE' });
}
