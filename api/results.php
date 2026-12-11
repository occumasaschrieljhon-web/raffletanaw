<?php
require __DIR__ . '/_auth.php';

// Public live results: no login, read only.
if ($m !== 'GET') fail('Method not allowed', 405);
if (!$rid) out(q('SELECT * FROM raffles ORDER BY draw_date DESC')->fetchAll());
out([
  'prizes' => q('SELECT id, name FROM prizes WHERE raffle_id=?', [$rid])->fetchAll(),
  'draws' => q('SELECT d.id, d.prize_id, p.name prize, t.number, u.name winner, d.note, d.drawn_at
    FROM draws d JOIN tickets t ON t.id=d.ticket_id JOIN users u ON u.id=t.buyer_id
    LEFT JOIN prizes p ON p.id=d.prize_id WHERE d.raffle_id=? ORDER BY d.id', [$rid])->fetchAll(),
]);
