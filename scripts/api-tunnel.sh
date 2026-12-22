#!/bin/bash
# Keeps the API tunnel alive and keeps api-address.txt in step with it.
# Run this in one terminal and leave it open:
#   bash scripts/api-tunnel.sh
#
# It uses Cloudflare Tunnel (cloudflared) first, and localhost.run as fallback.
# When it gets a new address, it checks that the address answers 200, then
# writes api-address.txt and pushes it. The site reads that file on every
# page load, so there is no rebuild or redeploy.
set -u
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
STATE="${LOCALAPPDATA:-$HOME/AppData/Local}/raffletanaw"
CF_BIN="$STATE/cloudflared.exe"
BASE_PATH="/chrieljhon/api/"
mkdir -p "$STATE"

# One watchdog only. A second copy would restart tunnels and fight over api-address.txt.
LOCK="$STATE/watchdog.lock"
if ! mkdir "$LOCK" 2>/dev/null; then
  OLD=$(cat "$LOCK/pid" 2>/dev/null)
  if [ -n "$OLD" ] && kill -0 "$OLD" 2>/dev/null; then
    echo "$(date +%T) watchdog already running (pid $OLD). Exit."
    exit 0
  fi
  rm -rf "$LOCK"
  mkdir "$LOCK" 2>/dev/null || exit 0
fi
echo $$ > "$LOCK/pid"
trap 'rm -rf "$LOCK"' EXIT

check_local() {
  [ "$(curl -s -m 10 -o /dev/null -w '%{http_code}' "http://localhost${BASE_PATH}health.php")" = "200" ]
}

health() {
  [ "$(curl -s -m 15 -o /dev/null -w '%{http_code}' "$1${BASE_PATH}health.php")" = "200" ]
}

publish() {
  local domain="$1"
  if [ "$(cat api-address.txt 2>/dev/null)" = "$domain${BASE_PATH}" ]; then return 0; fi
  if ! health "$domain"; then
    echo "$(date +%T) new address does not answer 200 yet: $domain"
    return 1
  fi
  printf '%s%s\n' "$domain" "$BASE_PATH" > api-address.txt
  git add api-address.txt
  git commit -q -m "Point the site at the new API address" || true
  for i in 1 2 3; do
    git push -q origin main && break
    sleep 3
  done
  echo "$(date +%T) new address: $domain${BASE_PATH}"
}

ensure_cloudflared() {
  [ -x "$CF_BIN" ] && return 0
  if [ -f /tmp/cf/cloudflared.exe ]; then
    cp /tmp/cf/cloudflared.exe "$CF_BIN" && chmod +x "$CF_BIN" && return 0
  fi
  echo "$(date +%T) downloading cloudflared..."
  curl -sL -m 120 -o "$CF_BIN" \
    https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe || true
  chmod +x "$CF_BIN" 2>/dev/null
  [ -s "$CF_BIN" ]
}

start_cloudflared() {
  local log="$STATE/cf.log" dom=""
  rm -f "$log"
  # QUIC drops on some networks and gives 530. HTTP/2 is steady.
  "$CF_BIN" tunnel --url http://localhost:80 --no-autoupdate --protocol http2 > "$log" 2>&1 &
  PID=$!
  for i in $(seq 1 25); do
    sleep 2
    kill -0 $PID 2>/dev/null || break
    dom=$(grep -oE "https://[a-z0-9-]+\.trycloudflare\.com" "$log" | head -1)
    [ -n "$dom" ] && break
  done
  [ -n "$dom" ] || return 1
  # A fresh quick tunnel can answer 530 for a while. Wait up to 90s for 200.
  for i in $(seq 1 45); do
    sleep 2
    kill -0 $PID 2>/dev/null || return 1
    health "$dom" && { DOMAIN="$dom"; return 0; }
  done
  return 1
}

start_localhostrun() {
  local log="$STATE/lhr.log" dom=""
  rm -f "$log"
  ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null \
    -o ServerAliveInterval=20 -o ServerAliveCountMax=3 -o ExitOnForwardFailure=yes \
    -R 80:localhost:80 nokey@localhost.run > "$log" 2>&1 &
  PID=$!
  for i in $(seq 1 30); do
    sleep 2
    kill -0 $PID 2>/dev/null || break
    dom=$(sed 's/\x1b\[[0-9;?]*[a-zA-Z]//g' "$log" | grep -oE "https://[a-z0-9]+\.app\.lhr\.life" | tail -1)
    [ -n "$dom" ] && break
  done
  [ -n "$dom" ] || return 1
  for i in $(seq 1 10); do
    sleep 2
    health "$dom" && { DOMAIN="$dom"; return 0; }
  done
  return 1
}

while true; do
  if ! check_local; then
    echo "$(date +%T) local API is down. Start Laragon Apache and MySQL. Retry in 20s."
    sleep 20
    continue
  fi

  PID=""
  DOMAIN=""
  cf_ok=0
  if ensure_cloudflared; then
    for attempt in 1 2 3; do
      if start_cloudflared; then cf_ok=1; break; fi
      kill $PID 2>/dev/null
      echo "$(date +%T) cloudflared attempt $attempt did not answer 200. Retrying."
      sleep 5
    done
  fi
  if [ "$cf_ok" = "1" ]; then
    echo "$(date +%T) cloudflared tunnel is up: $DOMAIN"
  else
    kill $PID 2>/dev/null
    echo "$(date +%T) cloudflared failed. Trying localhost.run."
    if start_localhostrun; then
      echo "$(date +%T) localhost.run tunnel is up: $DOMAIN"
    else
      kill $PID 2>/dev/null
      echo "$(date +%T) no tunnel address. Retry in 10s."
      sleep 10
      continue
    fi
  fi

  publish "$DOMAIN" || true

  # Stay here while the address answers. Restart the tunnel when it stops.
  fails=0
  while kill -0 $PID 2>/dev/null; do
    sleep 15
    if health "$DOMAIN"; then fails=0; else
      fails=$((fails + 1))
      echo "$(date +%T) health fail ($fails/2) on $DOMAIN"
      [ "$fails" -ge 2 ] && break
    fi
  done

  echo "$(date +%T) tunnel stopped. Restarting."
  kill $PID 2>/dev/null
  sleep 3
done
