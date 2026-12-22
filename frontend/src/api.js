// The PHP API address. The tunnel address changes when the tunnel restarts,
// so the site reads the current address from a small text file in this repo
// (api-address.txt). Then it falls back to the deployed setting.
// Order of use:
//   1. ?api=https://... at the end of the page link
//   2. api-address.txt in the GitHub repo (kept fresh by scripts/api-tunnel.sh)
//   3. VITE_API_URL from the Vercel project settings
//   4. addresses that worked in this browser before (newest first)
//   5. the local dev proxy at /api/
const ADDRESS_FILE =
  'https://raw.githubusercontent.com/occumasaschrieljhon-web/raffletanaw/main/api-address.txt';

const clean = value => (value || '').trim().replace(/\/*$/, '/');
const isLoopback = () => /^(localhost|127\.0\.0\.1)$/.test(location.hostname);

// Read api-address.txt (one address per line). Give up after a short time so a
// bad network cannot block the app.
async function fromRepo(timeoutMs = 2000) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), timeoutMs);
  try {
    const res = await fetch(ADDRESS_FILE + '?t=' + Date.now(), { signal: stop.signal, cache: 'no-store' });
    if (!res.ok) return [];
    const text = await res.text();
    return text
      .split('\n')
      .map(line => line.trim())
      .filter(line => /^https?:\/\//.test(line))
      .map(clean);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

// The addresses that answered before. A tunnel that is still alive keeps
// working even when api-address.txt has not moved on yet.
function remembered() {
  try {
    const list = JSON.parse(localStorage.getItem('apiList') || '[]');
    return Array.isArray(list) ? list.map(clean).filter(Boolean) : [];
  } catch {
    return [];
  }
}

function remember(base) {
  const list = [clean(base), ...remembered().filter(item => item !== clean(base))].slice(0, 4);
  localStorage.setItem('apiList', JSON.stringify(list));
  localStorage.setItem('apiUrl', list[0]);
}

let cachedBases = null;
let cachedAt = 0;

async function loadBases(fresh, timeoutMs) {
  if (!fresh && cachedBases && Date.now() - cachedAt < 30000) return cachedBases;
  const list = [];
  const add = value => {
    const base = clean(value);
    if (base && !list.includes(base)) list.push(base);
  };
  const fromLink = new URLSearchParams(location.search).get('api');
  if (fromLink) add(fromLink);
  const repo = await fromRepo(timeoutMs);
  repo.forEach(add);
  if (import.meta.env.VITE_API_URL) add(import.meta.env.VITE_API_URL);
  remembered().forEach(add);
  const saved = localStorage.getItem('apiUrl');
  if (saved) add(saved);
  if (isLoopback()) add('/api/');
  if (!list.length) list.push('/api/');
  cachedBases = list;
  cachedAt = Date.now();
  return list;
}

const wait = ms => new Promise(r => setTimeout(r, ms));

// One request with a time limit. A dead tunnel can hang, so do not wait forever.
async function once(target, init, timeoutMs) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), timeoutMs);
  try {
    return await fetch(target, { ...init, signal: stop.signal });
  } finally {
    clearTimeout(timer);
  }
}

// A free tunnel sometimes drops one request. Try again before we give up.
async function attempt(target, init) {
  let last;
  for (let i = 0; i < 3; i++) {
    try {
      const res = await once(target, init, 9000);
      if (res.status < 500) return res;
      last = res;
    } catch (e) { last = e; }
    if (i < 2) await wait(600);
  }
  if (last instanceof Error) throw last;
  return last;
}

function path(query) {
  const [name, ...rest] = query.split('&');
  const file = { login: 'auth.php?action=login', logout: 'auth.php?action=logout', me: 'auth.php?', public: 'results.php?' }[name] || `${name}.php?`;
  return file + (rest.length ? '&' + rest.join('&') : '');
}

function replyError(res, data) {
  const detail = typeof data.error === 'string' ? data.error : data.error?.message;
  if (res.status === 403) {
    return new Error('The API said 403. The Vercel site cannot run PHP, so VITE_API_URL must point to a live PHP server or tunnel.');
  }
  return new Error(detail || `API returned ${res.status}. Check that VITE_API_URL points to your PHP API.`);
}

export async function api(query, method = 'GET', body) {
  const init = { method, credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) };
  let bases = await loadBases(false);
  if (bases.length === 1 && bases[0] === '/api/' && !isLoopback()) {
    throw new Error('The API address is not set. Open this page with ?api=https://<server>/api/ at the end of the link, or set VITE_API_URL in Vercel.');
  }
  // A request can fail because the tunnel moved to a new address. In that case
  // read api-address.txt again and try the new address before we show an error.
  const tried = new Set();
  for (let round = 0; round < 3; round++) {
    for (const base of bases) {
      if (tried.has(base)) continue;
      tried.add(base);
      let res;
      try {
        res = await attempt(base + path(query), init);
      } catch {
        continue;
      }
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        if (base !== '/api/') remember(base);
        return data;
      }
      // 4xx is a real answer from the API (wrong password, not signed in).
      if (res.status < 500) throw replyError(res, data);
    }
    if (round < 2) {
      // Give the watchdog a moment to publish the new address, then read the
      // address file again. This covers a tunnel that just restarted.
      await wait(2000);
      bases = await loadBases(true, 4000);
    }
  }
  throw new Error('Cannot reach the API. Check that Laragon (Apache and MySQL) and the laptop tunnel (scripts/api-tunnel.sh) are running.');
}
export const send = (query, method, body, then) => api(query, method, body).then(then).catch(e => alert(e.message));
