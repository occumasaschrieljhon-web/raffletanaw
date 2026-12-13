#!/bin/bash
# Keeps the API tunnel alive and keeps api-address.txt in step with it.
# Run this in one terminal and leave it open:
#   bash scripts/api-tunnel.sh
# It restarts the tunnel when it drops, writes the new address to api-address.txt,
# and pushes that file. The site reads that file on every page load, so no rebuild.
set -u
cd "$(dirname "$0")/.."
LOG=/tmp/lhr_live.log

check_local() {
  [ "$(curl -s -m 10 -o /dev/null -w '%{http_code}' http://localhost/chrieljhon/api/health.php)" = "200" ]
}

publish() {
  local domain="$1"
  if [ "$(cat api-address.txt 2>/dev/null)" = "$domain/chrieljhon/api/" ]; then return 0; fi
  printf '%s/chrieljhon/api/\n' "$domain" > api-address.txt
  git add api-address.txt
  git commit -q -m "Point the site at the new API address" || true
  git push -q origin main || echo "Push failed. Run: git push origin main"
  echo "$(date +%T) new address: $domain/chrieljhon/api/"
}

while true; do
  if ! check_local; then
    echo "$(date +%T) local API is down. Start Laragon Apache and MySQL. Retry in 20s."
    sleep 20
    continue
  fi

  rm -f "$LOG"
  ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null \
    -o ServerAliveInterval=20 -o ServerAliveCountMax=3 -o ExitOnForwardFailure=yes \
    -R 80:localhost:80 nokey@localhost.run > "$LOG" 2>&1 &

  DOMAIN=""
  for i in $(seq 1 30); do
    sleep 2
    if ! kill -0 $! 2>/dev/null; then break; fi
    DOMAIN=$(sed 's/\x1b\[[0-9;?]*[a-zA-Z]//g' "$LOG" | grep -oE "https://[a-z0-9]+\.app\.lhr\.life" | tail -1)
    [ -n "$DOMAIN" ] && break
  done

  if [ -z "$DOMAIN" ]; then
    echo "$(date +%T) no address from the tunnel. Retry in 10s."
    kill $! 2>/dev/null
    sleep 10
    continue
  fi

  publish "$DOMAIN"

  # Stay here while the address answers. Restart the tunnel when it stops.
  fails=0
  while kill -0 $! 2>/dev/null; do
    sleep 45
    code=$(curl -s -m 20 -o /dev/null -w '%{http_code}' "$DOMAIN/chrieljhon/api/health.php")
    if [ "$code" = "200" ]; then fails=0; else
      fails=$((fails + 1))
      echo "$(date +%T) health $code ($fails/2)"
      [ "$fails" -ge 2 ] && break
    fi
  done

  echo "$(date +%T) tunnel stopped. Restarting."
  kill $! 2>/dev/null
  sleep 5
done
