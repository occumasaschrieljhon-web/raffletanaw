#!/bin/bash
# Starts the API tunnel, then points the Vercel site at the new address.
# Use it after a restart of the laptop, Laragon or the tunnel.
# Run from the project folder:  bash scripts/tunnel.sh
set -u
cd "$(dirname "$0")/.."
LOG=/tmp/lhr_live.log
rm -f "$LOG"

echo "1/4 Checking the local API..."
code=$(curl -s -m 10 -o /dev/null -w '%{http_code}' http://localhost/chrieljhon/api/health.php)
if [ "$code" != "200" ]; then
  echo "Local API is not 200 (got $code). Start Laragon Apache and MySQL first."
  exit 1
fi

echo "2/4 Starting the tunnel..."
nohup ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null \
  -o ServerAliveInterval=30 -o ExitOnForwardFailure=yes \
  -R 80:localhost:80 nokey@localhost.run > "$LOG" 2>&1 &

DOMAIN=""
for i in $(seq 1 30); do
  sleep 2
  DOMAIN=$(sed 's/\x1b\[[0-9;?]*[a-zA-Z]//g' "$LOG" | grep -oE "https://[a-z0-9]+\.app\.lhr\.life" | tail -1)
  [ -n "$DOMAIN" ] && break
done
if [ -z "$DOMAIN" ]; then
  echo "No tunnel address yet. See $LOG"
  exit 1
fi
echo "    Address: $DOMAIN"

echo "3/4 Checking the address from the internet..."
code=$(curl -s -m 25 -o /dev/null -w '%{http_code}' "$DOMAIN/chrieljhon/api/health.php")
if [ "$code" != "200" ]; then
  echo "Tunnel health is $code. Wait a few seconds and run this script again."
  exit 1
fi

echo "4/4 Updating Vercel and redeploying..."
npx --yes vercel env rm VITE_API_URL production --yes > /dev/null 2>&1
printf '%s/chrieljhon/api/\n' "$DOMAIN" | npx --yes vercel env add VITE_API_URL production > /dev/null 2>&1
npx --yes vercel --prod --yes
echo "Done. Open https://project-sigma-eight-58.vercel.app and press Ctrl+F5."
