const TOKEN_KEY = 'repair4u_token';

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

let onUnauthorized = null;

export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Serverul nu răspunde. Verifică dacă backend-ul este pornit.');
  }

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const kicked = res.status === 401 || (res.status === 403 && data?.error === 'Cont dezactivat');
    if (kicked && token && onUnauthorized) onUnauthorized();
    throw new ApiError(res.status, data?.error ?? 'A apărut o eroare neașteptată.');
  }

  return data;
}
