#!/usr/bin/env bash
# Runs in labwc using a dedicated wall-only profile without a desktop keyring.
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
# Never migrate passwords/cookies from the normal browser profile.
profile_dir="$HOME/.config/cribbiler/kiosk-profile"
if [[ -L "$profile_dir" || -L "$profile_dir/Default" ]]; then
  echo 'Refusing a symlink as the dedicated kiosk profile.' >&2
  exit 1
fi
mkdir -p -- "$profile_dir/Default"
chmod 700 -- "$profile_dir" "$profile_dir/Default"
preferences="$profile_dir/Default/Preferences"
if [[ ! -e "$preferences" ]]; then
  # First-run defaults only; never overwrite existing browser profile data.
  (
    set -o noclobber
    cat > "$preferences" <<'JSON'
{
  "credentials_enable_service": false,
  "credentials_enable_autosignin": false,
  "profile": { "password_manager_enabled": false },
  "autofill": { "credit_card_enabled": false }
}
JSON
  )
fi
exec /usr/bin/chromium --ozone-platform=wayland --kiosk \
  --user-data-dir="$profile_dir" --password-store=basic \
  --no-first-run --no-default-browser-check \
  http://127.0.0.1:7780/panel
