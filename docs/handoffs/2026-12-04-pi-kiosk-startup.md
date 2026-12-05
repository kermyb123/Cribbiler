# Pi backend confirmed; full-screen startup preparation

Branch codex/pi-kiosk-20261204, based on 12492b551eb856e5a2a8cae62bfe1089985e356d (Pi backend service task). Preserve all prior Preview 7, backup and motion-test work.

## Observed

User ran the service installer: systemd enable symlink created, cribbiler.service active and local panel API HTTP 200. User then said done after instructions to close SSH, reload, reboot and check enabled/active/dashboard. Treat backend SSH independence/reboot checks as user-confirmed; do not claim assistant executed them.

User supplied ls output: ~/.config/labwc/autostart does not exist; /etc/xdg/labwc/autostart exists, mode 644, 134 bytes. Active compositor process output was requested but not supplied, so the installer checks the running pi labwc process before changing anything.

## Prepared

Added tracked kiosk launcher, user-autostart template, guarded installer and KIOSK.md under deploy/raspberry-pi. First install only, as normal pi without sudo. Requires active backend, actual labwc session, current expected checkout and Chromium. Refuses existing user autostart/launcher, including symlinks. Validates shell syntax. New user startup calls the unmodified system startup script, then launches browser once local API returns HTTP 200. Existing Chromium profile/keyring/GPU/audio preserved. No hard-coded guessed Wayland socket, no original audio setup script, no voice installation and no global login/security change.

A previous apparent Pi browser hang was a hidden keychain request, resolved by user. Preserve the working profile. Kiosk does not suppress keyring prompts; inspect any recurrence. Desktop auto-login and screen blanking behavior have not been independently established. Display supports touch; final display will be larger and still needs mounting/audio/acoustics validation.

## Validation and continuation

Assistant cannot execute labwc/Chromium on the Pi from this host. Device installation and reboot launch are pending. User should fast-forward the new branch onto their clean Pi home branch, run bash tools/install-pi-kiosk.sh, then reboot and report whether dashboard appears automatically and touch works. If installer reports no labwc session or another preflight error, stop and inspect without deleting existing settings. If a login screen appears, configure desktop automatic login as a separate explicit setup step. Alt+F4 exits the kiosk for maintenance; backend stays up.

No app code/database changes, reseed, settings migration, package trim or extra full application suite run. Application passed all 3507 tests before these deployment-only changes. Next meaningful product development remains integrating approved Preview 7 and household services with persistent data/parent auth; do not mistake the original baseline UI for that implementation. Native resolution, backup restore drill and scheduled app/NAS/off-site backups remain pending.
