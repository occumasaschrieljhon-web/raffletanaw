import { useEffect, useState } from 'react';
import { useData, Picker } from './ui.jsx';
import { api, send } from './api.js';

// Public live results; the admin also gets the draw controls.
export default function Results({ admin }) {
  const [raffle, setRaffle] = useState('');
  const [data, load] = useData(raffle && `public&raffle_id=${raffle}`, 3000);
  const [busy, setBusy] = useState(false);
  const [rolling, setRolling] = useState(0);
  const [shown, setShown] = useState(null);

  // While a draw runs, show numbers rolling so the audience waits.
  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setRolling(1 + Math.floor(Math.random() * 99)), 60);
    return () => clearInterval(t);
  }, [busy]);

  // The server picks the winning ticket. We wait for the new draw, then reveal it.
  const draw = p => {
    if (busy || !confirm(`Draw ${p.name}?`)) return;
    setBusy(true);
    setShown(null);
    const old = new Set((data?.draws || []).map(d => d.id));
    send('draws', 'POST', { prize_id: p.id }, async () => {
      for (let i = 0; i < 15; i++) {
        await new Promise(r => setTimeout(r, 400));
        try {
          const fresh = await api(`public&raffle_id=${raffle}`);
          const win = fresh.draws.find(d => !old.has(d.id) && d.prize_id);
          if (win) {
            setShown(win);
            setBusy(false);
            load();
            return;
          }
        } catch { /* the next try may work */ }
      }
      setBusy(false);
      load();
    });
  };
  const note = d => { const text = prompt('Note (e.g. claimed)', d.note); if (text) send(`draws&id=${d.id}`, 'PUT', { note: text }, load); };

  const left = data?.prizes.filter(p => !data.draws.some(d => d.prize_id == p.id)) || [];
  const done = data?.draws.filter(d => d.prize_id) || [];
  const latest = shown || done[done.length - 1];

  return <>
    <div className="row"><Picker value={raffle} set={setRaffle} /></div>
    <div className="stage">
      {busy ? <><p className="big roll">#{String(rolling).padStart(2, '0')}</p><p>Drawing…</p></>
        : latest ? <><p className="big">#{latest.number}</p><p className="winner">{latest.winner}</p><small>{latest.prize} · {latest.note}</small></>
        : <p>{data ? 'No draw yet. The winning number shows here.' : 'Choose a raffle to see the live draw.'}</p>}
    </div>
    {admin && <div className="row">
      {left.length ? left.map(p => <button key={p.id} onClick={() => draw(p)} disabled={busy}>Draw {p.name}</button>)
        : data && <p>All prizes are drawn.</p>}
    </div>}
    <h2>Winners</h2>
    <div className="cards">{data?.draws.map(d => <div className="card" key={d.id}>
      <p>{d.prize || 'Voided draw'}</p><p className="big">#{d.number}</p><p>{d.winner}</p><small>{d.note}</small>
      {admin && <div className="row"><button className="ghost" onClick={() => note(d)}>Note</button>
        {d.prize_id && <button className="ghost" onClick={() => confirm('Void this draw?') && send(`draws&id=${d.id}`, 'DELETE', {}, load)}>Void</button>}</div>}
    </div>)}</div>
  </>;
}
