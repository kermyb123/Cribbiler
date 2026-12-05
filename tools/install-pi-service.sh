#!/usr/bin/env bash
# Install the reviewed service for the existing pi account and checkout.
set -euo pipefail
if [[ $(id -un) != pi || $EUID -eq 0 ]]; then
  echo 'Run this as the normal pi account, without sudo before bash.' >&2
  exit 1
fi
repo_root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)
if [[ "$repo_root" != /home/pi/Cribbiler ]]; then
  echo 'This unit expects /home/pi/Cribbiler. Stop and review paths for another checkout.' >&2
  exit 1
fi
for command in systemctl systemd-analyze ss curl sudo; do
  command -v "$command" >/dev/null || { echo "Required command missing: $command" >&2; exit 1; }
done
[[ -x /home/pi/.bun/bin/bun ]] || { echo 'Bun is missing.' >&2; exit 1; }
[[ -f "$repo_root/var/burrow.sqlite" ]] || { echo 'Existing database missing; nothing will be seeded by this installer.' >&2; exit 1; }
[[ -f "$repo_root/client/dist/index.html" ]] || { echo 'Build the client first.' >&2; exit 1; }
if systemctl cat cribbiler.service >/dev/null 2>&1; then
  echo 'A cribbiler.service already exists. Inspect it before making changes; nothing overwritten.' >&2
  exit 1
fi
listeners=$(ss -H -ltn 'sport = :7780')
if [[ -n "$listeners" ]]; then
  echo 'Port 7780 is still in use. Stop the manual bun start with Ctrl+C, then rerun.' >&2
  exit 1
fi
unit_source="$repo_root/deploy/raspberry-pi/cribbiler.service"
systemd-analyze verify "$unit_source"
sudo install -o root -g root -m 644 -- "$unit_source" /etc/systemd/system/cribbiler.service
sudo systemctl daemon-reload
sudo systemctl enable --now cribbiler.service
for attempt in {1..10}; do
  if systemctl is-active --quiet cribbiler.service &&
      [[ $(curl --noproxy '*' -s -o /dev/null -w '%{http_code}' --max-time 2 http://127.0.0.1:7780/api/panel || true) == 200 ]]; then
    echo 'Cribbiler service is active and its local panel API returns HTTP 200.'
    echo 'It is enabled for boot and no longer depends on this SSH terminal.'
    echo 'Reboot survival and touchscreen rendering still need your confirmation.'
    exit 0
  fi
  sleep 1
done
echo 'Service did not become ready. No database or application settings were replaced.' >&2
sudo systemctl status cribbiler.service --no-pager -l || true
sudo journalctl -u cribbiler.service -n 35 --no-pager
exit 1
