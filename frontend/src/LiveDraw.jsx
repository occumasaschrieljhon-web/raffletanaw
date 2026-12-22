import { useEffect, useState } from 'react';
import { useData, Picker } from './ui.jsx';
import { api, send } from './api.js';

// Public live results; the admin also gets the draw controls.
export default function Results({ admin }) {
  const [raffle, setRaffle] = useState('');
  const [data, load] = useData(raffle && `public&raffle_id=${raffle}`, 3000);
  // idle -> spinning -> paused (number stops) -> done (winner shows)
  const [phase, setPhase] = useState('idle');
  const [spinning, setSpinning] = useState(0);
  const [result, setResult] = useState(null);
  const [before, setBefore] = useState(null); // draws already on screen when the drum started

  // Remove a winner: the prize goes back to the list, the number stays used.
  const remove = d => confirm('Remove this winner? The prize can be drawn again, but this number will not win again.')
    && send(`draws&id=${d.id}`, 'DELETE', {}, () => { setResult(null); setPhase('idle'); load(); });
  const note = d => { const text = prompt('Note (e.g. claimed)', d.note); if (text) send(`draws&id=${d.id}`, 'PUT', { note: text }, load); };

  // The server picks the number first. The drum spins, slows down, stops, waits, then shows the winner.
  const draw = p => {
    if (phase === 'spinning') return;
    if (!confirm(`Draw ${p.name}?`)) return;
    setResult(null);
    setBefore(new Set((data?.draws || []).map(d => d.id)));
    setPhase('spinning');
    api('draws', 'POST', { prize_id: p.id }).then(({ draw: row }) => {
      const last = Number(row.number);
      const top = Math.max(last + 8, 20);
      let step = 0;
      const spin = () => {
        setSpinning(1 + Math.floor(Math.random() * top));
        const delay = Math.min(40 + step * 12, 300);
        if (delay < 300) { step++; setTimeout(spin, delay); return; }
        // Number stops here. Hold it for a moment, then reveal the winner.
        setSpinning(last);
        setPhase('paused');
        setTimeout(() => { setResult(row); setPhase('done'); load(); }, 1200);
      };
      spin();
    }).catch(e => { setPhase('idle'); alert(e.message); });
  };

  const left = data?.prizes.filter(p => !data.draws.some(d => d.prize_id == p.id)) || [];
  const done = data?.draws.filter(d => d.prize_id) || [];
  const latest = result || done[done.length - 1];
  const number = phase === 'idle' || phase === 'done' ? latest?.number : spinning;
  // A new winner stays hidden until the drum stops, so nobody sees the number early.
  const listed = (data?.draws || []).filter(d => !before || phase === 'done' || phase === 'idle' || before.has(d.id));

  return <>
    <div className="row"><Picker value={raffle} set={setRaffle} /></div>
    <div className={`stage ${phase}`}>
      <p className="label">{phase === 'spinning' ? 'Drawing' : phase === 'paused' ? 'Stopping' : latest ? latest.prize : 'Live draw'}</p>
      <p className={`drum ${phase === 'spinning' ? 'spin' : phase === 'done' && result ? 'win' : ''}`}>
        {number ? '#' + String(number).padStart(2, '0') : '--'}
      </p>
      {phase === 'done' && result
        ? <p className="winner">{result.winner}</p>
        : phase === 'paused'
          ? <p className="winner">Stopping the drum…</p>
          : <p className="winner">{latest ? latest.winner : data ? 'No winner yet' : 'Choose a raffle'}</p>}
    </div>
    {admin && <div className="row">
      {left.length ? left.map(p => <button key={p.id} onClick={() => draw(p)} disabled={phase !== 'idle' && phase !== 'done'}>Draw {p.name}</button>)
        : data && <p>All prizes are drawn.</p>}
    </div>}
    {!admin && <p><small>You must buy a ticket first. Only ticket holders can win.</small></p>}
    <h2>Winners</h2>
    <div className="cards">{listed.map(d => <div className="card" key={d.id}>
      <p>{d.prize || 'Removed draw'}</p><p className="big">#{d.number}</p><p>{d.winner}</p><small>{d.note}</small>
      {admin && <div className="row"><button className="ghost" onClick={() => note(d)}>Note</button>
        {d.prize_id && <button className="ghost" onClick={() => remove(d)}>Remove winner</button>}</div>}
    </div>)}</div>
  </>;
}
