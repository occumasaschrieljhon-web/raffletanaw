// The PHP API address. Order of use:
//   1. ?api=https://... in the page link (saved in this browser for later visits)
//   2. VITE_API_URL (set in Vercel project settings)
//   3. the local dev proxy at /api/
function apiBase() {
  try {
    const fromLink = new URLSearchParams(location.search).get('api');
    if (fromLink) { localStorage.setItem('apiUrl', fromLink); return fromLink; }
    return import.meta.env.VITE_API_URL || localStorage.getItem('apiUrl') || '/api/';
  } catch {
    return import.meta.env.VITE_API_URL || '/api/';
  }
}
const API = apiBase().replace(/\/*$/, '/');

function url(query) {
  const [name, ...rest] = query.split('&');
  const file = { login: 'auth.php?action=login', logout: 'auth.php?action=logout', me: 'auth.php?', public: 'results.php?' }[name] || `${name}.php?`;
  return API + file + (rest.length ? '&' + rest.join('&') : '');
}
export async function api(query, method = 'GET', body) {
  let res;
  try {
    res = await fetch(url(query), { method, credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  } catch {
    throw new Error('Cannot reach the API. The server or its tunnel is offline.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = typeof data.error === 'string' ? data.error : data.error?.message;
    throw new Error(detail || `API returned ${res.status}. Check that VITE_API_URL points to your PHP API.`);
  }
  return data;
}
export const send = (query, method, body, then) => api(query, method, body).then(then).catch(e => alert(e.message));
