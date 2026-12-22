<?php
// Shared by every endpoint: session, input, role checks, raffle locks.
require_once __DIR__ . '/db.php';

// The React app may run on another domain (Vercel). Allow the origins listed in the config.
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowed = load_config()['allowed_origins'] ?? [];
if ($origin !== '' && in_array($origin, $allowed, true)) {
  header('Access-Control-Allow-Origin: ' . $origin);
  header('Access-Control-Allow-Credentials: true');
  header('Vary: Origin');
}
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
  header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
  header('Access-Control-Allow-Headers: Content-Type');
  http_response_code(204);
  exit;
}
// A cross-site cookie needs SameSite=None and Secure, and that needs HTTPS.
$apiHost = $_SERVER['HTTP_HOST'] ?? '';
$crossSite = $origin !== '' && parse_url($origin, PHP_URL_HOST) !== strtok($apiHost, ':');
session_set_cookie_params([
  'httponly' => true,
  'samesite' => $crossSite ? 'None' : 'Lax',
  'secure' => $crossSite ? true : (!empty($_SERVER['HTTPS'])),
]);
session_start();

function out($data, $code = 200) { json_out($data, $code); }
function fail($msg, $code = 422) { json_out(['error' => $msg], $code); }

set_exception_handler(function (Throwable $e) {
  if ($e instanceof PDOException && $e->getCode() === '23000') fail('Duplicate or still in use', 409);
  error_log($e->getMessage());
  fail('Server error', 500);
});

function q($sql, $args = []) { $s = db()->prepare($sql); $s->execute($args); return $s; }

$id = (int)($_GET['id'] ?? 0);
$rid = (int)($_GET['raffle_id'] ?? 0);
$m = $_SERVER['REQUEST_METHOD'];
if ($m !== 'GET' && stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) fail('JSON only', 415);
$in = json_in();

function val($k) { global $in; $v = trim((string)($in[$k] ?? '')); if ($v === '') fail("$k is required"); return $v; }
function role(...$roles) {
  $u = q('SELECT id, name, email, role FROM users WHERE id=?', [$_SESSION['user_id'] ?? 0])->fetch();
  if (!$u) fail('Please sign in', 401);
  if ($roles && !in_array($u['role'], $roles)) fail('Not allowed', 403);
  return $u;
}
// Locks the raffle row so ticket sales and draws cannot run at the same time.
function lockRaffle($raffle) {
  if (!q('SELECT id FROM raffles WHERE id=? FOR UPDATE', [$raffle])->fetch()) fail('Raffle not found', 404);
}
// Tickets stay on sale while the raffle still has a prize to draw. The raffle
// closes only when every prize already has a winner.
function openRaffle($raffle) {
  lockRaffle($raffle);
  $prizes = (int)q('SELECT COUNT(*) FROM prizes WHERE raffle_id=?', [$raffle])->fetchColumn();
  if (!$prizes) return;
  $left = (int)q('SELECT COUNT(*) FROM prizes WHERE raffle_id=? AND id NOT IN (SELECT prize_id FROM draws WHERE prize_id IS NOT NULL)', [$raffle])->fetchColumn();
  if (!$left) fail('All prizes are already drawn. This raffle is closed.', 422);
}
function assigned($raffle, $u) {
  if ($u['role'] === 'seller' && !q('SELECT 1 FROM raffle_sellers WHERE raffle_id=? AND seller_id=?', [$raffle, $u['id']])->fetch())
    fail('Raffle not assigned to you', 403);
}

