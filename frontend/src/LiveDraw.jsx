import { useEffect, useState } from 'react';
import { useData, Picker } from './ui.jsx';
import { api, send } from './api.js';

// The live draw starts after this many tickets are sold.
const MIN_TICKETS = 5;
const when = value => {
  const d = new Date(String(value || '').replace(' ', 'T'));
  return isNaN(d) ? String(value || '') : d.toLocaleString();
};
// One key per day, so "today" and "yesterday" never mix up time zones.
const dayKey = d => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const now = new Date();
const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
const filters = {
  Today: d => d && dayKey(d) === dayKey(now),
  Yesterday: d => d && dayKey(d) === dayKey(yesterday),
  'This month': d => d && d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth(),
  'Last month': d => d && d.getFullYear() === lastMonth.getFullYear() && d.getMonth() === lastMonth.getMonth(),
  All: () => true,
};

// Public live results; the admin also gets the draw controls.
export default function Results({ admin }) {
  const [raffle, setRaffle] = useState('');
  const [data, load] = useData(raffle && `public&raffle_id=${raffle}`, 3000);
  const [history] = useData('public&history=1', 5000);
  const [range, setRange] = useState('Today');
  // idle -> spinning -> paused (number stops) -> done (winner shows) -> idle again
  const [phase, setPhase] = useState('idle');
  const [spinning, setSpinning] = useState(0);
  const [result, setResult] = useState(null);
  const [before, setBefore] = useState(null); // draws already on screen when the drum started

  // The winner never stays on the stage. After 10 seconds the stage clears and
  // the result lives in the history below.
  useEffect(() => {
    if (phase !== 'done') return;
    const t = setTimeout(() => { setPhase('idle'); setResult(null); }, 10000);
    return () => clearTimeout(t);
  }, [phase, result]);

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

  const sold = data?.tickets || 0;
  const canDraw = sold >= MIN_TICKETS;
  const left = data?.prizes.filter(p => !data.draws.some(d => d.prize_id == p.id)) || [];
  const done = data?.draws.filter(d => d.prize_id) || [];
  const number = phase === 'idle' ? null : phase === 'done' ? result?.number : spinning;
  // A new winner stays hidden until the drum stops, so nobody sees the number early.
  const listed = (data?.draws || []).filter(d => !before || phase === 'done' || phase === 'idle' || before.has(d.id));
  const rows = (history || []).filter(d => filters[range](new Date(String(d.drawn_at).replace(' ', 'T'))));

  return <>
    <div className="row"><Picker value={raffle} set={setRaffle} /></div>
    <div className={`stage ${phase}`}>
      <p className="label">{phase === 'spinning' ? 'Drawing' : phase === 'paused' ? 'Number locked' : phase === 'done' && result ? result.prize : 'Live draw'}</p>
      <p className={`drum ${phase === 'spinning' ? 'spin' : phase === 'done' && result ? 'win' : ''}`}>
        {number ? '#' + String(number).padStart(2, '0') : '--'}
      </p>
      {phase === 'done' && result
        ? <>
            <p className="winner">{result.winner}</p>
            <p className="winner small">#{String(result.number).padStart(2, '0')} · {when(result.drawn_at)}</p>
            {admin && <div className="row center"><button className="ghost" onClick={() => remove(result)}>Remove winner</button></div>}
          </>
        : phase === 'paused'
          ? <p className="winner">Stopping the drum…</p>
          : <p className="winner">{!data ? 'Choose a raffle' : canDraw ? 'Ready to draw' : `${sold} of ${MIN_TICKETS} tickets sold. The draw starts after ${MIN_TICKETS}.`}</p>}
    </div>
    {admin && <div className="row">
      {!data ? null : !canDraw ? <p>Tickets sold: {sold} of {MIN_TICKETS}. The draw is locked until {MIN_TICKETS} tickets are sold.</p>
        : left.length ? left.map(p => <button key={p.id} onClick={() => draw(p)} disabled={phase !== 'idle' && phase !== 'done'}>Draw {p.name}</button>)
        : <p>All prizes are drawn.</p>}
    </div>}
    {!admin && <p><small>You must buy a ticket first. Only ticket holders can win.</small></p>}

    <h2>History</h2>
    <div className="row">{Object.keys(filters).map(k => <button key={k} className={k === range ? '' : 'ghost'} onClick={() => setRange(k)}>{k}</button>)}</div>
    <div className="scroll"><table>
      <thead><tr><th>Date</th><th>Raffle</th><th>Prize</th><th>Number</th><th>Winner</th></tr></thead>
      <tbody>{rows.length ? rows.map(d => <tr key={d.id}>
        <td>{when(d.drawn_at)}</td><td>{d.raffle}</td><td>{d.prize || 'Removed draw'}</td>
        <td>#{String(d.number).padStart(2, '0')}</td><td>{d.winner}{d.note ? <small> · {d.note}</small> : null}</td>
      </tr>) : <tr><td colSpan="5">No winner in this period.</td></tr>}</tbody>
    </table></div>

    {admin && <><h2>This raffle</h2>
      <div className="cards">{listed.map(d => <div className="card" key={d.id}>
        <p>{d.prize || 'Removed draw'}</p><p className="big">#{d.number}</p><p>{d.winner}</p><small>{when(d.drawn_at)} {d.note}</small>
        <div className="row"><button className="ghost" onClick={() => note(d)}>Note</button>
          {d.prize_id && <button className="ghost" onClick={() => remove(d)}>Remove winner</button>}</div>
      </div>)}</div></>}
    {!admin && <><h2>This raffle</h2>
      <div className="cards">{listed.map(d => <div className="card" key={d.id}>
        <p>{d.prize || 'Removed draw'}</p><p className="big">#{d.number}</p><p>{d.winner}</p><small>{when(d.drawn_at)}</small>
      </div>)}</div></>}
  </>;
}
