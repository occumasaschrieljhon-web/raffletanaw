import { useState } from 'react';
import { useData, Picker } from './ui.jsx';
import { send } from './api.js';

// Public live results; the admin also gets the draw controls.
export default function Results({ admin }) {
  const [raffle, setRaffle] = useState('');
  const [data, load] = useData(raffle && `public&raffle_id=${raffle}`, 3000);
  const note = d => { const text = prompt('Note (e.g. claimed)', d.note); if (text) send(`draws&id=${d.id}`, 'PUT', { note: text }, load); };
  return <>
    <div className="row"><Picker value={raffle} set={setRaffle} /></div>
    {admin && <div className="row">{data?.prizes.filter(p => !data.draws.some(d => d.prize_id == p.id)).map(p =>
      <button key={p.id} onClick={() => send('draws', 'POST', { prize_id: p.id }, load)}>Draw {p.name}</button>)}</div>}
    <div className="cards">{data?.draws.map(d => <div className="card" key={d.id}>
      <p>{d.prize || 'Voided draw'}</p><p className="big">#{d.number}</p><p>{d.winner}</p><small>{d.note}</small>
      {admin && <div className="row"><button className="ghost" onClick={() => note(d)}>Note</button>
        {d.prize_id && <button className="ghost" onClick={() => confirm('Void this draw?') && send(`draws&id=${d.id}`, 'DELETE', {}, load)}>Void</button>}</div>}
    </div>)}</div>
  </>;
}
