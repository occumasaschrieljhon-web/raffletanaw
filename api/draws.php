<?php
require __DIR__ . '/_auth.php';

role('admin');
if ($m === 'GET') out(q('SELECT * FROM draws WHERE raffle_id=?', [$rid])->fetchAll());
if ($m === 'POST') { // draw one prize; the server picks the winner
  $prize = q('SELECT * FROM prizes WHERE id=?', [val('prize_id')])->fetch() ?: fail('Prize not found', 404);
  db()->beginTransaction();
  lockRaffle($prize['raffle_id']);
  if (q('SELECT 1 FROM draws WHERE prize_id=?', [$prize['id']])->fetch()) fail('Prize already drawn');
  // A ticket that already won (even a removed one) never wins again, so every draw gives a new number.
  // The draw waits for one free ticket, not for a fixed number of tickets.
  $pool = q('SELECT id FROM tickets WHERE raffle_id=? AND id NOT IN (SELECT ticket_id FROM draws)', [$prize['raffle_id']])->fetchAll(PDO::FETCH_COLUMN);
  if (!$pool) fail('No free ticket to draw yet. Add a ticket first.');
  q('INSERT INTO draws (raffle_id,prize_id,ticket_id) VALUES (?,?,?)', [$prize['raffle_id'], $prize['id'], $pool[random_int(0, count($pool) - 1)]]);
  $draw = q('SELECT d.id, d.prize_id, p.name prize, t.number, u.name winner FROM draws d
    JOIN tickets t ON t.id=d.ticket_id JOIN users u ON u.id=t.buyer_id
    LEFT JOIN prizes p ON p.id=d.prize_id WHERE d.id=?', [db()->lastInsertId()])->fetch();
  db()->commit();
  out(['ok' => true, 'draw' => $draw]);
}
if ($m === 'PUT') q('UPDATE draws SET note=? WHERE id=?', [val('note'), $id]); // winner can never be edited
if ($m === 'DELETE') q("UPDATE draws SET prize_id=NULL, note='VOIDED' WHERE id=?", [$id]); // stays visible
out(['ok' => true]);
