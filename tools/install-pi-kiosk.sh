#!/usr/bin/env bash
# First-install only. Never replace an existing personal labwc startup file.
set -euo pipefail
umask 077
if [[ $(id -un) != pi || $EUID -eq 0 ]]; then
  echo 'Run as the normal pi account without sudo before bash.' >&2
  exit 1
fi
repo_root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)
if [[ "$repo_root" != /home/pi/Cribbiler ]]; then
  echo 'This setup expects the existing /home/pi/Cribbiler checkout.' >&2
  exit 1
fi
for command in pgrep curl bash sh install systemctl; do
  command -v "$command" >/dev/null || { echo "Missing command: $command" >&2; exit 1; }
done
if ! pgrep -u "$(id -u)" -x labwc >/dev/null; then
  echo 'No labwc desktop running for pi. Stop and report this; no desktop settings changed.' >&2
  exit 1
fi
systemctl is-active --quiet cribbiler.service || { echo 'Backend service is not active.' >&2; exit 1; }
[[ -x /usr/bin/chromium ]] || { echo 'Chromium is missing.' >&2; exit 1; }
[[ -r /etc/xdg/labwc/autostart ]] || { echo 'System labwc startup file is missing.' >&2; exit 1; }
config_dir="$HOME/.config/labwc"
startup="$config_dir/autostart"
launcher="$HOME/.local/bin/cribbiler-kiosk"
if [[ -e "$startup" || -L "$startup" || -e "$launcher" || -L "$launcher" ]]; then
  echo 'Personal startup/launcher already exists. Nothing overwritten; inspect before updating.' >&2
  exit 1
fi
source_dir="$repo_root/deploy/raspberry-pi"
bash -n "$source_dir/cribbiler-kiosk.sh"
sh -n "$source_dir/labwc-autostart"
mkdir -p -- "$config_dir" "$HOME/.config/cribbiler" "$HOME/.local/bin"
install -m 700 -- "$source_dir/cribbiler-kiosk.sh" "$launcher"
install -m 700 -- "$source_dir/labwc-autostart" "$startup"
echo 'Kiosk startup installed. Existing system desktop startup remains in place.'
echo 'At the next pi desktop login it will wait for the backend, then open full screen.'
echo 'Existing Chromium profile/keyring, GPU acceleration and audio routing are unchanged.'
echo 'Reboot to test. If a login screen appears, desktop automatic login still needs configuration.'
echo 'Alt+F4 closes the kiosk for maintenance.'
echo 'Log: ~/.config/cribbiler/kiosk.log'
