// Merkezi API istemcisi — hem Vite dev proxy hem de FastAPI statik sunumu ile uyumludur.

export function getToken() {
  return localStorage.getItem('analitika_token') || '';
}

export function authHeaders(extra = {}) {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}`, ...extra } : { ...extra };
}

export async function apiFetch(path, options = {}) {
  const { headers = {}, ...rest } = options;
  const mergedHeaders = authHeaders(headers);
  const res = await fetch(path, { ...rest, headers: mergedHeaders });

  let data = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await res.json();
  }

  if (!res.ok) {
    const message = data?.detail || `İstek başarısız oldu (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}
