<?php
require __DIR__ . '/_auth.php';

$u = role();
if ($m === 'GET') {
  $where = 'WHERE (t.number LIKE ? OR b.name LIKE ?)';
  $find = '%' . ($_GET['q'] ?? '') . '%';
  $args = [$find, $find];
  if ($u['role'] === 'buyer') { $where .= ' AND t.buyer_id=?'; $args[] = $u['id']; }
  if ($u['role'] === 'seller') { $where .= ' AND t.raffle_id IN (SELECT raffle_id FROM raffle_sellers WHERE seller_id=?)'; $args[] = $u['id']; }
  if ($rid) { $where .= ' AND t.raffle_id=?'; $args[] = $rid; }
  $from = "FROM tickets t JOIN users b ON b.id=t.buyer_id JOIN raffles r ON r.id=t.raffle_id $where";
  $offset = (max(1, (int)($_GET['page'] ?? 1)) - 1) * 20;
  out([
    'total' => (int)q("SELECT COUNT(*) $from", $args)->fetchColumn(),
    'rows' => q("SELECT t.*, b.name buyer, r.title raffle $from ORDER BY t.raffle_id, t.number LIMIT 20 OFFSET $offset", $args)->fetchAll(),
  ]);
}
role('seller', 'admin');
if ($m === 'POST') role('seller');
db()->beginTransaction();
$old = null;
if ($m !== 'POST') {
  $old = q('SELECT * FROM tickets WHERE id=?', [$id])->fetch() ?: fail('Ticket not found', 404);
}
$raffle = $old ? $old['raffle_id'] : (int)val('raffle_id');
assigned($raffle, $u);
openRaffle($raffle);
if ($m === 'DELETE') q('DELETE FROM tickets WHERE id=?', [$id]);
else {
  $number = (int)val('number');
  $buyer = (int)val('buyer_id');
  if ($number < 1) fail('Ticket number must be 1 or higher');
  if (!q("SELECT 1 FROM users WHERE id=? AND role='buyer'", [$buyer])->fetch()) fail('Not a buyer');
  if ($old) q('UPDATE tickets SET number=?, buyer_id=? WHERE id=?', [$number, $buyer, $id]);
  else q('INSERT INTO tickets (raffle_id,number,buyer_id,seller_id) VALUES (?,?,?,?)', [$raffle, $number, $buyer, $u['id']]);
}
db()->commit();
out(['ok' => true]);
