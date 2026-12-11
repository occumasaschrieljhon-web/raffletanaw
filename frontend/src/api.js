
const API = '/api/';
function url(query) {
  const [name, ...rest] = query.split('&');
  const file = { login: 'auth.php?action=login', logout: 'auth.php?action=logout', me: 'auth.php?', public: 'results.php?' }[name] || `${name}.php?`;
  return API + file + (rest.length ? '&' + rest.join('&') : '');
}
export async function api(query, method = 'GET', body) {
  const res = await fetch(url(query), { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}
export const send = (query, method, body, then) => api(query, method, body).then(then).catch(e => alert(e.message));
