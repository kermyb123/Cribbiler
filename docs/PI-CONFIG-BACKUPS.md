# Selected Pi configuration checkpoints

Run `tools/Backup-CribbilerPi.ps1` from an interactive PowerShell terminal on the user's Windows PC. This creates a selected configuration backup, not a full microSD image or an application/database backup.

## Requirements

- Windows OpenSSH `ssh.exe` and `scp.exe`, and `tar.exe`.
- The PC must be able to SSH to the Pi. Use the actual home address privately as a parameter; do not put it in Git.
- The normal Pi account must be allowed to run sudo. Collection requests an SSH terminal so sudo can prompt for the Pi account password. Do not enable Windows sudo or change Pi sudo permissions. Collector metadata is redirected on the Pi and downloaded separately, keeping password prompts visible.
- Writable backup destination, default `D:\\Cribbiler-Backups`. A UNC share can be supplied instead.
- Interactive SSH passwords are prompted as needed, never saved in the helper. Normal host-key checking remains in effect.

## Run on Windows

```powershell
.\\Backup-CribbilerPi.ps1 -PiHost YOUR_PI_ADDRESS
```

Optional parameters: `-PiUser`, `-Port`, `-BackupRoot`. Use `Get-Help .\\Backup-CribbilerPi.ps1 -Detailed` for examples. Do not run it inside the Pi's Bash terminal.

The script creates Config, Data and Images directories under the backup destination. Data/Images are placeholders for later backup stages. Each configuration run gets a separate timestamped folder under Config.

## What is collected

Required: boot config, installed ReSpeaker v1 overlay, OS release information. If present: pre-HAT boot config copy, saved ALSA state, hostname, global/per-user ALSA config and the locally downloaded/compiled overlay sources. Also captures kernel, root disk free space, ALSA card lists/current HAT mixer and the Pi user's PipeWire status when available.

It does not modify network, boot or mixer settings and does not run `alsactl store`. It preserves saved ALSA state separately from current mixer diagnostics, including the known temporary jack-volume discrepancy. No recordings, photo libraries, Wi-Fi passwords, SSH private keys, application databases or application secrets are collected by this selected-file helper.

The generic collector is uploaded to the Pi account home and run with sudo; it writes a private temporary staging directory and a mode-600 archive under `~/cribbiler-backups`. Staging is cleaned after collection. Original archive and generic collector remain on the Pi so failure at the PC does not discard the source copy.

## Verification and failures

The PC downloads to a `.partial` name, compares SHA-256 with the Pi-computed hash, verifies tar readability and required file members, then renames the archive and creates `VERIFIED.txt`, a checksum sidecar and a contents list. If upload/collection/transfer/hash/member verification fails, it writes `FAILED.txt` and does not create a success marker. Review missing optional files inside the archive before relying on it.

A verified transfer is not a successful restore test. Do not blindly overwrite files on a different Pi/OS when restoring; review the saved OS/kernel and preserve the destination configuration first.

## Limits and later work

- A full offline microSD image and spare-card restore test remain required for complete recovery.
- Once the application exists, add SQLite-safe app-data/private-config backups as a separate stage.
- Daily automation and encrypted off-site Google Drive copies are not configured by this helper.
- Do not put the resulting private archives or diagnostics in this public repository.

Validation so far: PowerShell parser passed; four offline fixture cases passed (successful transfer/verification, hash mismatch, collector failure, missing required overlay). The remote Bash collector and real Pi/PC transfer have not yet been executed/tested by the assistant. The user must run the first real checkpoint and inspect its result.
