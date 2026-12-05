#!/usr/bin/env bash
# Runs in the existing labwc desktop session, preserving Chromium's working profile.
set -euo pipefail
umask 077
if [[ -z ${WAYLAND_DISPLAY:-} || -z ${XDG_RUNTIME_DIR:-} ]]; then
  echo 'No Wayland desktop session; launch from labwc, not a plain SSH shell.' >&2
  exit 1
fi
ready=0
for attempt in {1..30}; do
  if [[ $(curl --noproxy '*' -s -o /dev/null -w '%{http_code}' --max-time 2 http://127.0.0.1:7780/api/panel || true) == 200 ]]; then
    ready=1
    break
  fi
  sleep 1
done
if [[ $ready -ne 1 ]]; then
  echo 'Cribbiler API did not become ready; inspect cribbiler.service.' >&2
  exit 1
fi
exec /usr/bin/chromium --ozone-platform=wayland --kiosk \
  --no-first-run --no-default-browser-check \
  http://127.0.0.1:7780/panel
