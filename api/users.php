<?php
require __DIR__ . '/_auth.php';

$u = role('admin', 'seller');
if ($m === 'GET') out(q('SELECT id, name, email, role FROM users' . ($u['role'] === 'seller' ? " WHERE role='buyer'" : ''))->fetchAll());
role('admin');
if ($m === 'POST') {
  $new = val('role');
  if (!in_array($new, ['seller', 'buyer'])) fail('Role must be seller or buyer');
  q('INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,?)', [val('name'), val('email'), password_hash(val('password'), PASSWORD_DEFAULT), $new]);
  out(['ok' => true], 201);
}
fail('Method not allowed', 405);
