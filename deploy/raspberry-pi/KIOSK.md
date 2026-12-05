# Cribbiler full-screen startup on the configured Pi

Backend service installation and reboot checks are complete by user confirmation. This step launches the browser when the existing pi labwc desktop logs in. Desktop auto-login is required for an unattended boot; this installer does not change login policy.

## First install

From the Pi's clean installation branch:

```bash
cd ~/Cribbiler
git fetch origin
git merge --ff-only origin/codex/pi-kiosk-20261204
bash tools/install-pi-kiosk.sh
```

No sudo is needed. The installer checks for a running labwc desktop and active cribbiler.service, validates both shell files, then installs a user-owned launcher and startup file. It refuses existing personal startup/launcher files, including symlinks. On this Pi the personal autostart did not exist and the system /etc/xdg/labwc/autostart exists. The new startup invokes that original system script before starting Cribbiler; the original system file is never modified.

The launcher runs inside the actual desktop session, inheriting Wayland and PipeWire session variables, and waits for a local API HTTP 200 before Chromium. It uses Chromium's existing working profile and default keyring handling, retains GPU acceleration, and opens http://127.0.0.1:7780/panel in kiosk mode. It does not suppress keyring authentication, weaken the browser sandbox, install voice software, configure live integrations or alter audio routing. Close ordinary Chromium windows before an intentional desktop test; a reboot normally starts the clean desktop session.

## Verify

Reboot once installation reports success. The dashboard should open without a browser click after the pi desktop logs in. Confirm touch/navigation, backend enabled/active and normal HDMI playback. If the display stops at a login screen, configure desktop automatic login through Raspberry Pi settings before claiming unattended boot works. If a keychain prompt appears, bring it to the foreground and inspect it; do not disable keyring protection globally or assume a network problem.

For a failed launch, inspect:

```bash
cat ~/.config/cribbiler/kiosk.log
systemctl status cribbiler.service --no-pager -l
```

Use Alt+F4 on the physical keyboard to close the full-screen browser for maintenance. Closing Chromium does not stop the backend; this startup hook does not forcibly reopen a browser you intentionally closed. Reopen normally or log in/reboot to launch kiosk again.

To disable only this first-installed kiosk startup while retaining the unmodified system default on subsequent logins:

```bash
mv -n ~/.config/labwc/autostart ~/.config/labwc/autostart.cribbiler-disabled
```

The installer is first-install only. After a future Git update, review the installed copies before deliberately updating them; do not overwrite another session's personal desktop configuration.

## Scope and validation

Bun/Chromium, dependency install, build and all 3507 application tests already passed on the Pi. The server survives SSH closure/reboot. Shell syntax checks run on the Pi during this deployment-only installation. Kiosk installation, unattended boot, touch at boot and any native screen-blanking behavior remain pending actual device observation; no new complete test suite is required for these scripts.

This is still the original production Burrow UI. Preview 7 is the approved Cribbiler design, preserved but not yet integrated. Native display resolution and final-screen acoustics/readability validation remain open.
