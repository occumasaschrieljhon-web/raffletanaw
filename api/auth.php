<?php
require __DIR__ . '/_auth.php';

$action = $_GET['action'] ?? '';
if ($action === 'login' && $m === 'POST') {
  $u = q('SELECT * FROM users WHERE email=?', [val('email')])->fetch();
  if (!$u || !password_verify(val('password'), $u['password_hash'])) fail('Wrong email or password', 401);
  unset($u['password_hash']);
  session_regenerate_id(true);
  $_SESSION['user_id'] = $u['id'];
  out($u);
}
if ($action === '' && $m === 'GET') out(role());
if ($action === 'logout' && $m === 'POST') { session_destroy(); out(['ok' => true]); }

fail('Not found', 404);
