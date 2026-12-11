import { useEffect, useState } from 'react';
import { api, send } from './api.js';
import Login from './Login.jsx';
import Dashboard from './Dashboard.jsx';
import Raffles from './Raffles.jsx';
import Tickets from './Tickets.jsx';
import Results from './LiveDraw.jsx';
import Users from './Users.jsx';

export default function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState(location.hash === '#live' ? 'Live draw' : 'Dashboard');
  useEffect(() => { api('me').then(setUser).catch(() => {}); }, []);

  if (!user && page === 'Live draw') return <main><header><h1>RaffleTanaw live draw</h1><button onClick={() => setPage('Dashboard')}>Sign in</button></header><Results /></main>;
  if (!user) return <Login setUser={setUser} setPage={setPage} />;

  const pages = ['Dashboard', 'Raffles', 'Tickets', 'Live draw', ...(user.role === 'admin' ? ['Users'] : [])];
  return <div className="app">
    <aside><h2>RaffleTanaw</h2>{pages.map(p => <button key={p} className={p === page ? '' : 'ghost'} onClick={() => setPage(p)}>{p}</button>)}<small>Developed by Chriel Jhon M. Umas-as</small></aside>
    <main><header><h1>{page}</h1><span>{user.name} ({user.role})</span><button className="ghost" onClick={() => send('logout', 'POST', {}, () => { setUser(null); setPage('Dashboard'); })}>Logout</button></header>
      {page === 'Dashboard' && <Dashboard user={user} />}
      {page === 'Raffles' && <Raffles user={user} />}
      {page === 'Tickets' && <Tickets user={user} />}
      {page === 'Live draw' && <Results admin={user.role === 'admin'} />}
      {page === 'Users' && <Users />}
    </main></div>;
}
