#!/usr/bin/env bash
# Issues Let's Encrypt certificates and enables HTTPS redirects.
# Run on the VPS only after ubetterenergy.ir, www, and api resolve to this server,
# because Let's Encrypt validates over HTTP.
set -euo pipefail

EMAIL="${1:-admin@ubetterenergy.com}"
IP_EXPECTED="46.34.163.198"

for host in ubetterenergy.ir www.ubetterenergy.ir api.ubetterenergy.ir; do
  got="$(dig +short "$host" A | head -1)"
  if [ "$got" != "$IP_EXPECTED" ]; then
    echo "ABORT: $host resolves to '${got:-nothing}', expected $IP_EXPECTED."
    echo "Wait for DNS to propagate, then re-run."
    exit 1
  fi
  echo "OK: $host -> $got"
done

certbot --nginx \
  -d ubetterenergy.ir -d www.ubetterenergy.ir -d api.ubetterenergy.ir \
  --agree-tos --no-eff-email -m "$EMAIL" \
  --redirect --non-interactive

nginx -t && systemctl reload nginx
systemctl list-timers 'certbot*' --no-pager || true

echo
echo "Certificates installed. Verifying HTTPS:"
for u in https://ubetterenergy.ir https://www.ubetterenergy.ir https://api.ubetterenergy.ir/health; do
  printf '  %s -> %s\n' "$u" "$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$u")"
done
