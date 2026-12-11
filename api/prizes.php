<?php
require __DIR__ . '/_auth.php';

role('admin');
if ($m === 'GET') out(q('SELECT * FROM prizes WHERE raffle_id=?', [$rid])->fetchAll());
if ($m === 'POST') q('INSERT INTO prizes (raffle_id,name) VALUES (?,?)', [val('raffle_id'), val('name')]);
if ($m === 'PUT') q('UPDATE prizes SET name=? WHERE id=?', [val('name'), $id]);
if ($m === 'DELETE') q('DELETE FROM prizes WHERE id=?', [$id]);
out(['ok' => true]);
