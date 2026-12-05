/**
 * Diagnose motion-loop timestamp handling on the Pi without changing app code.
 * Run: bun tools/check-motion-timestamps.ts
 * Only synthetic video and disposable files under the OS temp directory are used.
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ffmpegArgs } from '../server/modules/pensieve/motion.ts';

const ffmpeg = Bun.which('ffmpeg');
const ffprobe = Bun.which('ffprobe');
if (!ffmpeg || !ffprobe) throw new Error('ffmpeg and ffprobe must be on PATH.');

function run(argv: string[]): string {
  const result = Bun.spawnSync(argv, { timeout: 60_000 });
  if (result.exitCode !== 0) {
    throw new Error(`Command failed (${result.exitCode}): ${argv[0]}\n${result.stderr.toString()}`);
  }
  return result.stdout.toString();
}

function frames(file: string): number {
  const value = Number(run([ffprobe!, '-v', 'error', '-count_frames',
    '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_frames',
    '-of', 'csv=p=0', file]).trim());
  if (!Number.isInteger(value) || value < 1) throw new Error('Invalid frame count.');
  return value;
}

console.log(run([ffmpeg, '-version']).split('\n')[0]);
console.log('Synthetic clips only. App settings, photos and database are unchanged.');
const dir = mkdtempSync(join(tmpdir(), 'cribbiler-motion-check-'));
try {
  for (const seconds of [1, 3]) {
    const input = join(dir, `input-${seconds}.mov`);
    run([ffmpeg, '-hide_banner', '-loglevel', 'error', '-f', 'lavfi',
      '-i', 'testsrc=size=640x480:rate=30', '-f', 'lavfi', '-i', 'sine=frequency=440',
      '-t', String(seconds), '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
      '-c:a', 'pcm_s16le', '-f', 'mov', input]);
    const inputFrames = frames(input);
    if (inputFrames !== seconds * 30) throw new Error('Unexpected synthetic source length.');
    console.log(`Source: ${seconds}s, ${inputFrames} frames; expected loop: ${inputFrames * 2 - 2}.`);
    const base = ffmpegArgs(ffmpeg, input, join(dir, 'unused.mp4'));
    const filterIndex = base.indexOf('-vf') + 1;
    const codecIndex = base.indexOf('-c:v');
    const graph = base[filterIndex]!;
    const splitIndex = graph.indexOf(',split[forward][back]');
    if (filterIndex < 1 || codecIndex < 0 || splitIndex < 0 ||
        !graph.endsWith('concat=n=2:v=1:a=0')) {
      throw new Error('App graph changed; stopping diagnostic.');
    }
    const pre = graph.slice(0, splitIndex);
    // Count raw frames before H.264/MP4 or automatic output frame dropping.
    for (const [label, filter] of [
      ['FPS stage', pre],
      ['Reverse interior', pre + ',trim=start_frame=1,setpts=PTS-STARTPTS,reverse,trim=start_frame=1,setpts=PTS-STARTPTS'],
      ['Joined filter', graph],
    ]) {
      const argv = base.slice(0, codecIndex);
      argv[filterIndex] = filter!;
      argv.push('-c:v', 'rawvideo', '-fps_mode', 'passthrough', '-f', 'framehash', '-');
      const lines = run(argv).split('\n').filter(line => line.trim() && !line.startsWith('#'));
      console.log(`  ${label}: ${lines.length} raw frames`);
    }
    const variants = [
      { label: 'Current app', suffix: '', options: [] },
      { label: 'Even timestamps', suffix: ',setpts=N/(30*TB)', options: [] },
      { label: 'Passthrough', suffix: '', options: ['-fps_mode', 'passthrough'] },
      { label: 'Explicit CFR 30', suffix: '', options: ['-r', '30', '-fps_mode', 'cfr'] },
    ];
    for (const [index, variant] of variants.entries()) {
      const output = join(dir, `output-${seconds}-${index}.mp4`);
      const argv = ffmpegArgs(ffmpeg, input, output);
      // Keep the default-mode comparison reproducible after the app pins CFR.
      for (let i = argv.length - 2; i >= 0; i--) {
        if (argv[i] === '-r' || argv[i] === '-fps_mode' || argv[i] === '-enc_time_base') {
          argv.splice(i, 2);
        }
      }
      argv[filterIndex] += variant.suffix;
      argv.splice(argv.length - 1, 0, ...variant.options);
      run(argv);
      console.log(`  ${variant.label}: ${frames(output)} encoded frames`);
    }
  }
} finally {
  // dir is the fresh OS-generated directory created above, never a user-supplied path.
  rmSync(dir, { recursive: true, force: true });
}
