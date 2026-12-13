// The PHP API address. The tunnel address changes when the tunnel restarts,
// so the site reads the current address from a small text file in this repo
// (api-address.txt). Then it falls back to the deployed setting.
// Order of use:
//   1. ?api=https://... at the end of the page link (saved in this browser)
//   2. api-address.txt in the GitHub repo (kept fresh by scripts/api-tunnel.sh)
//   3. VITE_API_URL from the Vercel project settings
//   4. the local dev proxy at /api/
const ADDRESS_FILE =
  'https://raw.githubusercontent.com/occumasaschrieljhon-web/raffletanaw/main/api-address.txt';

const clean = value => (value || '').trim().replace(/\/*$/, '/');

// Read api-address.txt. Give up after 2 seconds so a bad network cannot block the app.
async function fromRepo() {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 2000);
  try {
    const res = await fetch(ADDRESS_FILE + '?t=' + Date.now(), { signal: stop.signal, cache: 'no-store' });
    if (!res.ok) return '';
    const line = (await res.text()).split('\n')[0].trim();
    return /^https?:\/\//.test(line) ? clean(line) : '';
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

let pending = null;
function apiBase() {
  if (pending) return pending;
  pending = (async () => {
    const fromLink = new URLSearchParams(location.search).get('api');
    if (fromLink) {
      localStorage.setItem('apiUrl', fromLink);
      return clean(fromLink);
    }
    const repo = await fromRepo();
    if (repo) {
      localStorage.setItem('apiUrl', repo);
      return repo;
    }
    const fromEnv = import.meta.env.VITE_API_URL;
    if (fromEnv) return clean(fromEnv);
    return clean(localStorage.getItem('apiUrl') || '/api/');
  })();
  return pending;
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

function path(query) {
  const [name, ...rest] = query.split('&');
  const file = { login: 'auth.php?action=login', logout: 'auth.php?action=logout', me: 'auth.php?', public: 'results.php?' }[name] || `${name}.php?`;
  return file + (rest.length ? '&' + rest.join('&') : '');
}

export async function api(query, method = 'GET', body) {
  const base = await apiBase();
  // Vercel answers 403 for any /api/ path, so a missing address must fail clearly.
  if (base === '/api/' && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    throw new Error('The API address is not set. Open this page with ?api=https://<server>/api/ at the end of the link, or set VITE_API_URL in Vercel.');
  }
  let res;
  try {
    res = await attempt(base + path(query), { method, credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  } catch {
    throw new Error('Cannot reach the API. Check that the laptop tunnel (scripts/api-tunnel.sh) and Laragon are running.');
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
