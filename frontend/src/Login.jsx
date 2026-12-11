import { useState } from 'react';
import { send } from './api.js';

const demos = [
  { role: 'Admin', email: 'admin@raffle.test' },
  { role: 'Seller', email: 'seller@raffle.test' },
  { role: 'Buyer', email: 'buyer@raffle.test' },
];

export default function Login({ setUser, setPage }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const login = e => { e.preventDefault(); send('login', 'POST', { email, password }, setUser); };
  const fill = d => { setEmail(d.email); setPassword('password'); };
  return <form className="login" onSubmit={login}>
    <h1>RaffleTanaw</h1>
    <input name="email" type="email" placeholder="Email" required value={email} onChange={e => setEmail(e.target.value)} />
    <input name="password" type="password" placeholder="Password" required value={password} onChange={e => setPassword(e.target.value)} />
    <button>Sign in</button>
    <small>Demo access (password: password). Tap a role to fill it in.</small>
    <div className="demos">{demos.map(d => <button type="button" key={d.email} className="ghost" onClick={() => fill(d)}>{d.role}</button>)}</div>
    <button type="button" className="ghost" onClick={() => setPage('Live draw')}>Watch live draw</button>
    <small>Developed by Chriel Jhon M. Umas-as</small></form>;
}
