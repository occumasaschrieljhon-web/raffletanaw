import { useData, fields, Select } from './ui.jsx';
import { send } from './api.js';

export default function Users() {
  const [list, load] = useData('users');
  const add = e => { const f = e.target; send('users', 'POST', fields(e), () => { f.reset(); load(); }); };
  return <>
    <form className="row" onSubmit={add}><input name="name" placeholder="Name" required /><input name="email" type="email" placeholder="Email" required />
      <input name="password" type="password" placeholder="Password" required /><select name="role"><option>buyer</option><option>seller</option></select><button>Add user</button></form>
    <div className="card scroll"><table><tbody>{list?.map(u => <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td></tr>)}</tbody></table></div>
  </>;
}
