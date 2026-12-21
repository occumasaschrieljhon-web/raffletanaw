<?php
// POST /api/login.php  { "email": "...", "password": "..." }
// Same as auth.php?action=login, so a client can post here directly.
require __DIR__ . '/_auth.php';

if ($m === 'GET') {
  // A browser open on this file must not get a 404.
  out(['ok' => true, 'endpoint' => 'login', 'method' => 'POST', 'fields' => ['email', 'password']]);
}

if ($m === 'POST') {
  $u = q('SELECT * FROM users WHERE email=?', [val('email')])->fetch();
  if (!$u || !password_verify(val('password'), $u['password_hash'])) fail('Wrong email or password', 401);
  unset($u['password_hash']);
  session_regenerate_id(true);
  $_SESSION['user_id'] = $u['id'];
  out($u);
}

fail('Method not allowed', 405);
