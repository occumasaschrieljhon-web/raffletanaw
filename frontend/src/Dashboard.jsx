import { useState } from 'react';
import { useData } from './ui.jsx';

export default function Dashboard({ user }) {
  const [raffles] = useData('raffles');
  const [tickets] = useData('tickets');
  const [find, setFind] = useState('');
  const [picked, setPicked] = useState('');
  const shown = raffles?.filter(r => r.title.toLowerCase().includes(find.toLowerCase()));
  const raffle = raffles?.find(r => r.id == picked) || raffles?.[0];
  const [results] = useData(raffle ? `public&raffle_id=${raffle.id}` : null, 3000);

  return <div className="dash">
    <section>
      <input className="search" placeholder="Search raffles" value={find} onChange={e => setFind(e.target.value)} />
      <div className="cards">
        <div className="card"><p className="big">{raffles?.length ?? '…'}</p>{user.role === 'seller' ? 'Assigned raffles' : 'Raffles'}</div>
        <div className="card"><p className="big">{tickets?.total ?? '…'}</p>{user.role === 'buyer' ? 'My tickets' : 'Tickets sold'}</div>
      </div>
      <h2>Raffles</h2>
      <div className="cards">{shown?.map(r => <button key={r.id} className={`card pick ${raffle?.id === r.id ? 'on' : ''}`} onClick={() => setPicked(r.id)}>
        <b>{r.title}</b><br />Draw date: {r.draw_date}</button>)}</div>
      <h2>{user.role === 'buyer' ? 'My tickets' : 'Tickets'}</h2>
      <div className="card scroll"><table><tbody>{tickets?.rows.slice(-5).map(t =>
        <tr key={t.id}><td>#{t.number}</td><td>{t.raffle}</td><td>{t.buyer}</td></tr>)}</tbody></table></div>
    </section>
    <div className="card">
      <h2>Winners</h2><p>{raffle?.title}</p>
      {results?.draws.filter(d => d.prize_id).map(d => <p key={d.id}><b>#{d.number}</b> {d.winner}<br /><small>{d.prize}</small></p>)}
      {results && !results.draws.some(d => d.prize_id) && <p>No winners yet. Prizes: {results.prizes.map(p => p.name).join(', ') || 'none added'}</p>}
    </div>
  </div>;
}
