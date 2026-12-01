import { api } from './client.js';

export function getOrders({ status, search } = {}) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (search) params.set('search', search);
  const query = params.toString();
  return api(`/orders${query ? `?${query}` : ''}`);
}

export function getOrder(id) {
  return api(`/orders/${id}`);
}

export function createOrder(data) {
  return api('/orders', { method: 'POST', body: data });
}

export function updateOrderStatus(id, status) {
  return api(`/orders/${id}/status`, { method: 'PUT', body: { status } });
}

export function getMyOrders() {
  return api('/orders/my');
}

export function claimOrder(orderId, telefon) {
  return api('/orders/claim', { method: 'POST', body: { order_id: orderId, telefon } });
}
