import { useEffect, useState } from 'react';
import { api } from './api.js';

export function useData(query, every) {
  const [data, setData] = useState(null);
  const load = () => query && api(query).then(setData).catch(() => setData(null));
  useEffect(() => { load(); if (every) { const t = setInterval(load, every); return () => clearInterval(t); } }, [query]);
  return [data, load];
}
export const fields = e => { e.preventDefault(); return Object.fromEntries(new FormData(e.target)); };
export const Select = ({ name, list, label = 'name', ...p }) => (
  <select name={name} required {...p}><option value="">Choose {name.replace('_id', '')}</option>
    {list?.map(x => <option key={x.id} value={x.id}>{x[label]}</option>)}</select>
);
export const Picker = ({ value, set }) => {
  const [list] = useData('public');
  return <Select name="raffle_id" list={list} label="title" value={value} onChange={e => set(e.target.value)} />;
};
