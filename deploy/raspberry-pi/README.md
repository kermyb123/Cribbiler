# Native Pi dashboard service

For the configured Trixie Pi with account pi, Bun at /home/pi/.bun/bin/bun and checkout /home/pi/Cribbiler. The application has already been seeded, built and opened successfully. These files only make the backend independent of SSH; browser kiosk launch is a later step.

## Install

Fetch and fast-forward the separate service branch onto the clean Pi installation branch:

```bash
cd ~/Cribbiler
git fetch origin
git merge --ff-only origin/codex/pi-service-20261204
```

Stop the manual bun start in its existing SSH terminal with Ctrl+C. Do not kill an unidentified process using the port. Then run as pi:

```bash
bash tools/install-pi-service.sh
```

The installer prompts for sudo normally. It refuses an existing cribbiler.service or occupied port, requires the existing database/client build, and validates the unit before installing. It never seeds/resets the database and never writes .env. If installation fails after the unit is copied, inspect status/logs before retrying; the existing-unit refusal is intentional.

The service uses explicit executable/working-directory/PATH values (including bunx), runs as pi, restarts on failure with a bounded restart rate and is enabled at boot. Bun reads project configuration from the same checkout; environment variables exported only in the manual SSH shell are not automatically carried into systemd. Keep private integration configuration in the project's private environment files and review before moving any shell-only settings.

## Verify

After the installer reports active and local API HTTP 200, reload the dashboard and close the old SSH connection. Verify it still works. Reboot when ready, reconnect, then run:

```bash
systemctl is-enabled cribbiler.service
systemctl is-active cribbiler.service
curl -sS --max-time 10 -o /dev/null -w 'HTTP %{http_code}\n' http://127.0.0.1:7780/api/panel
```

Expected: enabled, active, HTTP 200. Browser autostart is not configured by this service; open Chromium manually for now.

## Operations

```bash
sudo systemctl restart cribbiler.service
sudo systemctl stop cribbiler.service
systemctl status cribbiler.service --no-pager -l
sudo journalctl -u cribbiler.service -n 50 --no-pager
```

To return to manual operation, disable/stop the service, then bun start from the checkout:

```bash
sudo systemctl disable --now cribbiler.service
```

The unit and installer remain in GitHub; installed systemd copy does not automatically update after a Git pull. Review and deliberately install future unit revisions. No audio/network/desktop changes, application data backup scheduling, application integration or kiosk startup is performed here. Preserve all existing backup milestones.
