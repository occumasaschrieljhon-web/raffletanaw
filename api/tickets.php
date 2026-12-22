<?php
require __DIR__ . '/_auth.php';

$u = role();
// A buyer cannot see other buyers' tickets, so this small list tells the form
// which numbers are already sold. Then the buyer can pick a free one.
if ($m === 'GET' && !empty($_GET['sold']) && $rid) {
  $rows = q('SELECT number FROM tickets WHERE raffle_id=? ORDER BY number', [$rid])->fetchAll();
  out(['taken' => array_map('intval', array_column($rows, 'number'))]);
}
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

if ($u['role'] === 'buyer') {
  // A buyer can only buy. The buyer types the number, so the ticket is theirs before the draw.
  if ($m !== 'POST') fail('Not allowed', 403);
  db()->beginTransaction();
  $raffle = (int)val('raffle_id');
  openRaffle($raffle); // locks the raffle and stops sales once a draw started
  $number = (int)val('number');
  if ($number < 1) { db()->rollBack(); fail('Ticket number must be 1 or higher'); }
  $taken = q('SELECT buyer_id FROM tickets WHERE raffle_id=? AND number=?', [$raffle, $number])->fetch();
  if ($taken) {
    db()->rollBack();
    // Same buyer, same number: the first try reached the server and the answer
    // got lost in the tunnel. Say it worked, so the buyer does not buy twice.
    if ((int)$taken['buyer_id'] === (int)$u['id']) out(['ok' => true, 'numbers' => [$number], 'again' => true]);
    $sold = array_map('intval', array_column(
      q('SELECT number FROM tickets WHERE raffle_id=? ORDER BY number', [$raffle])->fetchAll(), 'number'
    ));
    out(['error' => "Ticket #$number is already taken. Choose another number.", 'taken' => $sold], 409);
  }
  // The ticket keeps a seller for the records: the first seller of the raffle, or the buyer.
  $seller = q('SELECT seller_id FROM raffle_sellers WHERE raffle_id=? LIMIT 1', [$raffle])->fetchColumn() ?: $u['id'];
  q('INSERT INTO tickets (raffle_id,number,buyer_id,seller_id) VALUES (?,?,?,?)', [$raffle, $number, $u['id'], $seller]);
  db()->commit();
  out(['ok' => true, 'numbers' => [$number]]);
}

role('seller', 'admin');
db()->beginTransaction();
$old = null;
if ($m !== 'POST') {
  $old = q('SELECT * FROM tickets WHERE id=?', [$id])->fetch() ?: fail('Ticket not found', 404);
}
$raffle = $old ? $old['raffle_id'] : (int)val('raffle_id');
assigned($raffle, $u);
if ($m === 'DELETE') {
  // A ticket can be removed at any time, even after the raffle closed.
  // Its draw rows go too, so the prize is free again and the number can be drawn again.
  q('DELETE FROM draws WHERE ticket_id=?', [$id]);
  q('DELETE FROM tickets WHERE id=?', [$id]);
} else {
  openRaffle($raffle);
  $number = (int)val('number');
  $buyer = (int)val('buyer_id');
  if ($number < 1) fail('Ticket number must be 1 or higher');
  if (!q("SELECT 1 FROM users WHERE id=? AND role='buyer'", [$buyer])->fetch()) fail('Not a buyer');
  if ($old) q('UPDATE tickets SET number=?, buyer_id=? WHERE id=?', [$number, $buyer, $id]);
  else q('INSERT INTO tickets (raffle_id,number,buyer_id,seller_id) VALUES (?,?,?,?)', [$raffle, $number, $buyer, $u['id']]);
}
db()->commit();
out(['ok' => true]);
