#!/usr/bin/env bash
# Checks the live backend. Exit 0 = healthy, 1 = down (after three attempts).
# /api/health answers 200 even when the database is down, so read the body.
set -u
BASE="${1:-https://www.ks-polonia.de/api}"
PAUSE="${CHECK_PAUSE:-30}"

check() {
  local health captcha
  health=$(curl -sS --fail-with-body -m 25 "$BASE/health" 2>&1) || { echo "health: ${health:0:200}"; return 1; }
  jq -e '.api == "ok" and .database == "ok"' <<<"$health" >/dev/null 2>&1 || { echo "health: ${health:0:200}"; return 1; }
  captcha=$(curl -sS --fail-with-body -m 25 "$BASE/captcha-token" 2>&1) || { echo "captcha-token: ${captcha:0:200}"; return 1; }
  jq -e '.token | length > 20' <<<"$captcha" >/dev/null 2>&1 || { echo "captcha-token: no token returned"; return 1; }
}

for attempt in 1 2 3; do
  if reason=$(check); then echo "Backend OK"; exit 0; fi
  echo "Attempt $attempt failed - $reason"
  [ "$attempt" = 3 ] || sleep "$PAUSE"
done
exit 1
