import { useState, useEffect } from 'react';
import { useData, fields, Select } from './ui.jsx';
import { api, send } from './api.js';

export default function Tickets({ user }) {
  const buyer = user.role === 'buyer';
  const [q, setQ] = useState(''), [page, setPage] = useState(1);
  const [data, load] = useData(`tickets&q=${encodeURIComponent(q)}&page=${page}`);
  const [raffles] = useData('raffles');
  const [buyers] = useData(buyer ? null : 'users');
  // The numbers already sold for the picked raffle, so the buyer picks a free one.
  const [rid, setRid] = useState('');
  const [taken, setTaken] = useState([]);
  useEffect(() => {
    if (!buyer || !rid) { setTaken([]); return; }
    api(`tickets&sold=1&raffle_id=${rid}`).then(r => setTaken(r.taken || [])).catch(() => setTaken([]));
  }, [rid, buyer, data]);
  const add = e => {
    const f = e.target;
    send('tickets', 'POST', fields(e), r => {
      f.reset();
      load();
      // A buyer gets the numbers back. The seller and the admin get only "ok".
      if (r.numbers) alert('You bought ticket #' + r.numbers.join(', ') + '. Good luck!');
      else alert('Ticket added.');
    });
  };
  const edit = t => { const number = prompt('Ticket number', t.number); if (number) send(`tickets&id=${t.id}`, 'PUT', { number, buyer_id: t.buyer_id }, load); };
  return <>
    {buyer && <form className="row" onSubmit={add}>
      <Select name="raffle_id" list={raffles} label="title" value={rid} onChange={e => setRid(e.target.value)} />
      <input name="number" type="number" min="1" placeholder="Your ticket no." required />
      <button>Buy ticket</button></form>}
    {buyer && <p><small>Choose a free number. It is yours before the draw, and only ticket holders can win.</small></p>}
    {buyer && rid && <p><small>{taken.length ? `Numbers already taken: ${taken.map(n => '#' + n).join(', ')}` : 'No number is taken yet. Pick any number.'}</small></p>}
    {!buyer && <form className="row" onSubmit={add}>
      <Select name="raffle_id" list={raffles} label="title" /><input name="number" type="number" min="1" placeholder="Ticket no." required />
      <Select name="buyer_id" list={buyers?.filter(b => b.role === 'buyer')} /><button>Add ticket</button></form>}
    <div className="row"><input placeholder="Search number or buyer" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} /></div>
    <div className="card scroll"><table><thead><tr><th>No.</th><th>Raffle</th><th>Buyer</th><th></th></tr></thead>
      <tbody>{data?.rows.map(t => <tr key={t.id}><td>#{t.number}</td><td>{t.raffle}</td><td>{t.buyer}</td><td>{!buyer && <>
        <button className="ghost" onClick={() => edit(t)}>Edit</button> <button className="ghost" onClick={() => confirm('Delete ticket?') && send(`tickets&id=${t.id}`, 'DELETE', {}, load)}>Delete</button></>}</td></tr>)}</tbody></table></div>
    {data?.total > 20 && <div className="row"><button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>Page {page}<button disabled={page * 20 >= data.total} onClick={() => setPage(page + 1)}>Next</button></div>}
  </>;
}
