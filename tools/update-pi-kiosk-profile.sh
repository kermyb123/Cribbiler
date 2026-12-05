#!/usr/bin/env bash
# Update only the known previously-installed Cribbiler launcher.
set -euo pipefail
umask 077
if [[ $(id -un) != pi || $EUID -eq 0 ]]; then
  echo 'Run as the normal pi account, without sudo before bash.' >&2
  exit 1
fi
repo_root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)
[[ "$repo_root" == /home/pi/Cribbiler ]] || { echo 'Unexpected checkout path.' >&2; exit 1; }
installed="$HOME/.local/bin/cribbiler-kiosk"
source_file="$repo_root/deploy/raspberry-pi/cribbiler-kiosk.sh"
baseline='ec6989f25d159bfd130a8ca023d8b41bdcfc040e:deploy/raspberry-pi/cribbiler-kiosk.sh'
[[ -f "$installed" && ! -L "$installed" ]] || { echo 'Expected installed launcher missing or symlink; stop and inspect.' >&2; exit 1; }
bash -n "$source_file"
if cmp -s -- "$installed" "$source_file"; then
  echo 'Updated kiosk launcher already installed. Reboot to test.'
  exit 0
fi
git -C "$repo_root" cat-file -e "$baseline"
if ! cmp -s -- "$installed" <(git -C "$repo_root" show "$baseline"); then
  echo 'Installed launcher has other changes. Nothing overwritten; stop and inspect.' >&2
  exit 1
fi
backup=$(mktemp "$HOME/.local/bin/cribbiler-kiosk.before-profile.XXXXXX")
cp -p -- "$installed" "$backup"
install -m 700 -- "$source_file" "$installed"
echo "Launcher updated; previous copy saved at $backup"
echo 'Next boot uses a new wall-only profile with password saving initially disabled.'
echo 'Only that profile uses the basic password backend; it does not use keyring encryption.'
echo 'Your normal Chromium profile, desktop keyring, app database and audio settings are untouched.'
echo 'Reboot to confirm full-screen startup without a keyring prompt.'
