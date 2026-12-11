<?php
require __DIR__ . '/_auth.php';

$u = role();
if ($m === 'GET') {
  if ($u['role'] === 'seller') out(q('SELECT r.* FROM raffles r JOIN raffle_sellers s ON s.raffle_id=r.id WHERE s.seller_id=?', [$u['id']])->fetchAll());
  out(q('SELECT * FROM raffles ORDER BY draw_date DESC')->fetchAll());
}
role('admin');
if ($m === 'POST') q('INSERT INTO raffles (title,draw_date) VALUES (?,?)', [val('title'), val('draw_date')]);
if ($m === 'PUT') q('UPDATE raffles SET title=?, draw_date=? WHERE id=?', [val('title'), val('draw_date'), $id]);
if ($m === 'DELETE') q('DELETE FROM raffles WHERE id=?', [$id]); // blocked by FK once tickets exist
out(['ok' => true]);
