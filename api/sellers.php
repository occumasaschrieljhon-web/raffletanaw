<?php
require __DIR__ . '/_auth.php';

role('admin');
if ($m === 'GET') out(q('SELECT seller_id FROM raffle_sellers WHERE raffle_id=?', [$rid])->fetchAll());
if ($m === 'POST') {
  if (!q("SELECT 1 FROM users WHERE id=? AND role='seller'", [val('seller_id')])->fetch()) fail('Not a seller');
  q('INSERT INTO raffle_sellers VALUES (?,?)', [val('raffle_id'), val('seller_id')]);
}
if ($m === 'DELETE') q('DELETE FROM raffle_sellers WHERE raffle_id=? AND seller_id=?', [$rid, $id]);
out(['ok' => true]);
