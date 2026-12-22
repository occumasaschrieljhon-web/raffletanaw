<?php
require __DIR__ . '/_auth.php';

// Public live results: no login, read only.
if ($m !== 'GET') fail('Method not allowed', 405);
// History: every winner, every raffle, newest first. A removed winner stays here
// (prize is null), so the record is never lost.
if (isset($_GET['history'])) out(q('SELECT d.id, d.prize_id, r.title raffle, p.name prize, t.number, u.name winner, d.note, d.drawn_at
  FROM draws d JOIN tickets t ON t.id=d.ticket_id JOIN users u ON u.id=t.buyer_id
  JOIN raffles r ON r.id=d.raffle_id LEFT JOIN prizes p ON p.id=d.prize_id
  ORDER BY d.drawn_at DESC, d.id DESC')->fetchAll());
if (!$rid) out(q('SELECT * FROM raffles ORDER BY draw_date DESC')->fetchAll());
out([
  'prizes' => q('SELECT id, name FROM prizes WHERE raffle_id=?', [$rid])->fetchAll(),
  // The draw can start after 5 tickets. The front end shows the progress.
  'tickets' => (int)q('SELECT COUNT(*) FROM tickets WHERE raffle_id=?', [$rid])->fetchColumn(),
  'draws' => q('SELECT d.id, d.prize_id, p.name prize, t.number, u.name winner, d.note, d.drawn_at
    FROM draws d JOIN tickets t ON t.id=d.ticket_id JOIN users u ON u.id=t.buyer_id
    LEFT JOIN prizes p ON p.id=d.prize_id WHERE d.raffle_id=? ORDER BY d.id', [$rid])->fetchAll(),
]);
