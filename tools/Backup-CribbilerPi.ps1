<#
.SYNOPSIS
Creates and verifies a selected boot/audio configuration checkpoint from a Pi.
.DESCRIPTION
Run on your own Windows PC in an interactive PowerShell terminal. Requires
OpenSSH ssh/scp and tar. Passwords are prompted by SSH, never stored here.
The Pi account must be allowed to run sudo; its password is prompted on the Pi.
This is NOT a whole-card image or an application/database backup.
.EXAMPLE
.\Backup-CribbilerPi.ps1 -PiHost YOUR_PI_ADDRESS -BackupRoot D:\Cribbiler-Backups
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [ValidatePattern('^[A-Za-z0-9][A-Za-z0-9.-]*$')]
    [string]$PiHost,
    [ValidatePattern('^[a-z_][a-z0-9_-]*[$]?$')]
    [string]$PiUser = 'pi',
    [ValidateRange(1, 65535)]
    [int]$Port = 22,
    [string]$BackupRoot = 'D:\Cribbiler-Backups'
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
foreach ($tool in @('ssh.exe', 'scp.exe', 'tar.exe')) {
    if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) {
        throw "Required Windows tool is missing: $tool"
    }
}
if (-not [System.IO.Path]::IsPathRooted($BackupRoot)) {
    throw 'BackupRoot must be an absolute local path or a UNC share path.'
}

$collector = @'
#!/usr/bin/env bash
set -euo pipefail
umask 077
if [[ $(id -u) -ne 0 || -z ${SUDO_USER:-} || ${SUDO_USER:-} == root ]]; then
    printf '%s\n' 'Run this collector using sudo from the normal Pi account.' >&2
    exit 1
fi
owner=$SUDO_USER
owner_uid=$(id -u "$owner")
owner_gid=$(id -g "$owner")
owner_home=$(getent passwd "$owner" | cut -d: -f6)
[[ -n "$owner_home" && -d "$owner_home" ]] || exit 1
backup_root="$owner_home/cribbiler-backups"
if [[ -L "$backup_root" ]]; then
    printf '%s\n' 'Refusing a symlink as the backup directory.' >&2
    exit 1
fi
install -d -m 700 -o "$owner_uid" -g "$owner_gid" "$backup_root"
stamp=$(date -u +%Y%m%dT%H%M%SZ)
name="pi-config-$stamp-$$"
stage=$(mktemp -d "$backup_root/.stage-$name-XXXXXX")
cleanup() {
    if [[ -d "$stage" && "$stage" == "$backup_root"/.stage-* ]]; then
        rm -rf -- "$stage"
    fi
}
trap cleanup EXIT
mkdir -p "$stage/Info"
required=(
    /boot/firmware/config.txt
    /boot/firmware/overlays/respeaker-2mic-v1_0.dtbo
    /etc/os-release
)
optional=(
    /boot/firmware/config.txt.before-respeaker
    /var/lib/alsa/asound.state
    /etc/hostname
    /etc/asound.conf
    "$owner_home/.asoundrc"
    "$owner_home/cribbiler-setup/audio/respeaker.dts"
    "$owner_home/cribbiler-setup/audio/respeaker.dtbo"
)
for item in "${required[@]}"; do
    if [[ ! -f "$item" ]]; then
        printf 'Required file missing: %s\n' "$item" >&2
        exit 1
    fi
    cp -L --parents --preserve=mode,timestamps -- "$item" "$stage"
done
printf '%s\n' "${required[@]}" > "$stage/Info/included-files.txt"
for item in "${optional[@]}"; do
    if [[ -f "$item" ]]; then
        cp -L --parents --preserve=mode,timestamps -- "$item" "$stage"
        printf '%s\n' "$item" >> "$stage/Info/included-files.txt"
    else
        printf '%s\n' "$item" >> "$stage/Info/missing-optional-files.txt"
    fi
done
uname -a > "$stage/Info/kernel.txt"
date -u --iso-8601=seconds > "$stage/Info/collected-utc.txt"
df -h / > "$stage/Info/root-space.txt"
for tool in arecord aplay; do
    if command -v "$tool" >/dev/null 2>&1; then
        "$tool" -l > "$stage/Info/$tool.txt" 2>&1 || true
    fi
done
if command -v amixer >/dev/null 2>&1; then
    amixer -c seeed2micvoicec scontents > "$stage/Info/hat-mixer.txt" 2>&1 || true
fi
if command -v wpctl >/dev/null 2>&1; then
    runuser -u "$owner" -- env XDG_RUNTIME_DIR="/run/user/$owner_uid" \
        wpctl status > "$stage/Info/pipewire-status.txt" 2>&1 || true
fi
cat > "$stage/Info/README.txt" <<'NOTE'
Cribbiler Pi selected configuration checkpoint.
Contains selected boot/audio files and diagnostic inventories, not a full OS.
No application database, photo library, recordings, SSH private keys or Wi-Fi
connection credentials are collected. Future app-data backups are separate.
No mixer/boot/network settings are changed; alsactl store is NOT run.
Preserves both saved ALSA state (if present) and current mixer diagnostics.
Headphone-jack volume reset remains unresolved; HDMI is the intended output.
Review the file list and missing optional files before depending on this copy.
Restore only after reviewing the matching Pi/OS and preserving its existing
configuration; do not blindly overwrite a different installation.
This archive does not replace a full offline microSD image and restore test.
NOTE
archive="$backup_root/$name.tar.gz"
[[ ! -e "$archive" ]] || exit 1
tar -czf "$archive" -C "$stage" .
tar -tzf "$archive" >/dev/null
hash=$(sha256sum "$archive" | cut -d' ' -f1)
printf '%s  %s\n' "$hash" "$(basename "$archive")" > "$archive.sha256"
chmod 600 "$archive" "$archive.sha256"
chown "$owner_uid:$owner_gid" "$archive" "$archive.sha256"
printf 'CRIBBILER_ARCHIVE=%s\n' "$archive"
printf 'CRIBBILER_SHA256=%s\n' "$hash"
'@

$target = '{0}@{1}' -f $PiUser, $PiHost
$runId = (Get-Date).ToUniversalTime().ToString('yyyyMMddTHHmmssZ') + '-' + [guid]::NewGuid().ToString('N').Substring(0, 8)
$checkpointFolder = Join-Path (Join-Path $BackupRoot 'Config') $runId
foreach ($folder in @($checkpointFolder, (Join-Path $BackupRoot 'Data'), (Join-Path $BackupRoot 'Images'))) {
    New-Item -ItemType Directory -Path $folder -Force | Out-Null
}
$remoteName = 'cribbiler-config-collector-' + $runId + '.sh'
$tempScript = Join-Path ([System.IO.Path]::GetTempPath()) $remoteName
$resultFile = Join-Path $checkpointFolder 'collector-result.txt'
$phase = 'preparing collector'
try {
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText($tempScript, $collector.Replace("`r`n", "`n") + "`n", $utf8NoBom)
    Write-Host 'SSH may prompt for the Pi password during upload, collection and download.'
    Write-Host 'No passwords are saved. Existing SSH host-key checks remain enabled.'
    $phase = 'uploading collector'
    & scp.exe -P $Port $tempScript ('{0}:{1}' -f $target, $remoteName)
    if ($LASTEXITCODE -ne 0) { throw 'Collector upload failed.' }

    $phase = 'collecting selected Pi configuration'
    Write-Host 'Collecting selected boot/audio files; this does not change their settings.'
    Write-Host 'Enter the Pi password again at the sudo prompt if requested.'
    & ssh.exe -tt -p $Port $target "sudo bash ~/$remoteName > ~/$remoteName.result"
    if ($LASTEXITCODE -ne 0) {
        throw 'Collector failed. Check the Pi sudo error above; do not change sudo permissions.'
    }
    $phase = 'downloading collector result'
    & scp.exe -P $Port ('{0}:{1}.result' -f $target, $remoteName) $resultFile
    if ($LASTEXITCODE -ne 0) { throw 'Collector result download failed.' }
    $result = Get-Content -LiteralPath $resultFile -Raw
    $archiveMatch = [regex]::Match($result, '(?m)^CRIBBILER_ARCHIVE=(/[^\r\n]+)\r?$')
    $hashMatch = [regex]::Match($result, '(?m)^CRIBBILER_SHA256=([a-fA-F0-9]{64})\r?$')
    if (-not $archiveMatch.Success -or -not $hashMatch.Success) {
        throw 'Collector did not return an archive path and SHA-256. No verified backup exists.'
    }
    $remoteArchive = $archiveMatch.Groups[1].Value.Trim()
    if ($remoteArchive -notmatch '^/[A-Za-z0-9_./-]+/cribbiler-backups/pi-config-[A-Za-z0-9-]+\.tar\.gz$') {
        throw 'Collector returned an unexpected archive path; download stopped.'
    }
    $expectedHash = $hashMatch.Groups[1].Value.ToLowerInvariant()
    $archiveName = ($remoteArchive -split '/')[-1]
    $finalArchive = Join-Path $checkpointFolder $archiveName
    $partialArchive = $finalArchive + '.partial'
    $phase = 'downloading archive'
    & scp.exe -P $Port ('{0}:{1}' -f $target, $remoteArchive) $partialArchive
    if ($LASTEXITCODE -ne 0) { throw 'Archive download failed; any partial file is not a verified backup.' }
    $phase = 'verifying archive hash and contents'
    $actualHash = (Get-FileHash -LiteralPath $partialArchive -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($actualHash -ne $expectedHash) { throw 'SHA-256 mismatch. Keep the .partial file for diagnosis; do not use it as a backup.' }
    $members = @(& tar.exe -tzf $partialArchive)
    if ($LASTEXITCODE -ne 0) { throw 'Downloaded archive failed its tar readability check.' }
    $normalizedMembers = @($members | ForEach-Object { $_ -replace '^\./', '' })
    foreach ($requiredMember in @('boot/firmware/config.txt', 'boot/firmware/overlays/respeaker-2mic-v1_0.dtbo', 'etc/os-release', 'Info/README.txt', 'Info/included-files.txt')) {
        if ($normalizedMembers -notcontains $requiredMember) { throw "Archive missing required member: $requiredMember" }
    }
    Move-Item -LiteralPath $partialArchive -Destination $finalArchive
    [System.IO.File]::WriteAllText($finalArchive + '.sha256', "$actualHash  $archiveName`n", $utf8NoBom)
    [System.IO.File]::WriteAllLines((Join-Path $checkpointFolder 'archive-contents.txt'), [string[]]$members, $utf8NoBom)
    $summary = @(
        'Verified selected Pi configuration checkpoint.',
        'Created UTC: ' + (Get-Date).ToUniversalTime().ToString('o'),
        'SHA-256 matches the Pi archive and tar contents are readable.',
        'This is NOT a full microSD image, an app-data backup or a restore test.',
        'No scheduled backups or cloud copies have been configured.',
        'Boot/audio configuration, saved ALSA state if present, and diagnostic inventories only.',
        'Review missing-optional-files.txt inside the archive for unavailable optional files.',
        'The collector and original archive remain in the Pi account home/backup directory.'
    )
    [System.IO.File]::WriteAllLines((Join-Path $checkpointFolder 'VERIFIED.txt'), [string[]]$summary, $utf8NoBom)
    Write-Host "VERIFIED CONFIG CHECKPOINT: $finalArchive" -ForegroundColor Green
    Write-Host 'Full-card recovery imaging and a spare-card restore test are still pending.'
} catch {
    $failure = "FAILED during ${phase}: $($_.Exception.Message)"
    [System.IO.File]::WriteAllText((Join-Path $checkpointFolder 'FAILED.txt'), $failure)
    throw $failure
} finally {
    if (Test-Path -LiteralPath $tempScript) { Remove-Item -LiteralPath $tempScript -Force }
}
