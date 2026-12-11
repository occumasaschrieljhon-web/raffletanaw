import { useData, fields, Select } from './ui.jsx';
import { send } from './api.js';

export default function Raffles({ user }) {
  const admin = user.role === 'admin';
  const [list, load] = useData('raffles');
  const [users] = useData(admin ? 'users' : null);
  const add = e => { const f = e.target; send('raffles', 'POST', fields(e), () => { f.reset(); load(); }); };
  const edit = r => {
    const title = prompt('Title', r.title), draw_date = title && prompt('Draw date (YYYY-MM-DD)', r.draw_date);
    if (draw_date) send(`raffles&id=${r.id}`, 'PUT', { title, draw_date }, load);
  };
  return <>
    {admin && <form className="row" onSubmit={add}><input name="title" placeholder="Raffle title" required /><input name="draw_date" type="date" required /><button>Add raffle</button></form>}
    <div className="cards">{list?.map(r => <div className="card" key={r.id}>
      <h3>{r.title}</h3><p>Draw date: {r.draw_date}</p>
      {admin && <>
        <div className="row"><button className="ghost" onClick={() => edit(r)}>Edit</button>
          <button className="ghost" onClick={() => confirm('Delete raffle?') && send(`raffles&id=${r.id}`, 'DELETE', {}, load)}>Delete</button></div>
        <Prizes raffle={r.id} sellers={users?.filter(u => u.role === 'seller')} />
      </>}
    </div>)}</div>
  </>;
}

function Prizes({ raffle, sellers }) {
  const [prizes, load] = useData(`prizes&raffle_id=${raffle}`);
  const [assigned, reload] = useData(`sellers&raffle_id=${raffle}`);
  const add = () => { const name = prompt('Prize name'); if (name) send('prizes', 'POST', { raffle_id: raffle, name }, load); };
  const edit = p => { const name = prompt('Prize name', p.name); if (name) send(`prizes&id=${p.id}`, 'PUT', { name }, load); };
  return <>
    {prizes?.map(p => <div className="row" key={p.id}><span>{p.name}</span><button className="ghost" onClick={() => edit(p)}>Edit</button><button className="ghost" onClick={() => send(`prizes&id=${p.id}`, 'DELETE', {}, load)}>Remove</button></div>)}
    <button onClick={add}>Add prize</button><p>Sellers</p>
    {sellers?.map(s => {
      const on = assigned?.some(a => a.seller_id == s.id);
      return <label className="row" key={s.id}><input type="checkbox" checked={!!on} onChange={() => on
        ? send(`sellers&raffle_id=${raffle}&id=${s.id}`, 'DELETE', {}, reload)
        : send('sellers', 'POST', { raffle_id: raffle, seller_id: s.id }, reload)} />{s.name}</label>;
    })}
  </>;
}
