// The PHP API address. Order of use:
//   1. VITE_API_URL (set in Vercel project settings)
//   2. ?api=https://... in the page link (saved in this browser for later visits)
//   3. the local dev proxy at /api/
// VITE_API_URL comes first so an old saved address cannot win over the deploy.
function apiBase() {
  const fromEnv = import.meta.env.VITE_API_URL;
  if (fromEnv) return fromEnv;
  try {
    const fromLink = new URLSearchParams(location.search).get('api');
    if (fromLink) { localStorage.setItem('apiUrl', fromLink); return fromLink; }
    return localStorage.getItem('apiUrl') || '/api/';
  } catch {
    return '/api/';
  }
}
const API = apiBase().replace(/\/*$/, '/');
// Vercel answers 403 for any /api/ path, so a missing address must fail clearly.
const noAddress = API === '/api/' && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname);

function url(query) {
  const [name, ...rest] = query.split('&');
  const file = { login: 'auth.php?action=login', logout: 'auth.php?action=logout', me: 'auth.php?', public: 'results.php?' }[name] || `${name}.php?`;
  return API + file + (rest.length ? '&' + rest.join('&') : '');
}
const wait = ms => new Promise(r => setTimeout(r, ms));
// A free tunnel sometimes drops one request. Try again before we show an error.
async function attempt(target, init) {
  let last;
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(target, init);
      if (res.status < 500) return res;
      last = res;
    } catch (e) { last = e; }
    if (i < 2) await wait(700);
  }
  if (last instanceof Error) throw last;
  return last;
}
export async function api(query, method = 'GET', body) {
  if (noAddress) throw new Error('The API address is not set. Open this page with ?api=https://<server>/api/ at the end of the link, or set VITE_API_URL in Vercel.');
  let res;
  try {
    res = await attempt(url(query), { method, credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  } catch {
    throw new Error('Cannot reach the API. The server or its tunnel is offline.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = typeof data.error === 'string' ? data.error : data.error?.message;
    if (res.status === 403) throw new Error('The API said 403. The Vercel site cannot run PHP, so VITE_API_URL must point to a live PHP server or tunnel.');
    throw new Error(detail || `API returned ${res.status}. Check that VITE_API_URL points to your PHP API.`);
  }
  return data;
}
export const send = (query, method, body, then) => api(query, method, body).then(then).catch(e => alert(e.message));
