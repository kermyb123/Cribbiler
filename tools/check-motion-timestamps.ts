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
    for (const normalize of [false, true]) {
      const output = join(dir, `output-${seconds}-${normalize}.mp4`);
      const argv = ffmpegArgs(ffmpeg, input, output);
      if (normalize) {
        const filterIndex = argv.indexOf('-vf') + 1;
        const suffix = 'concat=n=2:v=1:a=0';
        if (filterIndex < 1 || !argv[filterIndex]?.endsWith(suffix)) {
          throw new Error('Filter differs from the reviewed source; stopping diagnostic.');
        }
        // The candidate exists only in this subprocess argument array.
        // Count-based PTS leaves the forward/reverse frame order untouched.
        argv[filterIndex] += ',setpts=N/(30*TB)';
      }
      run(argv);
      console.log(`  ${normalize ? 'Even timestamps' : 'Current app'}: ${frames(output)} frames`);
    }
  }
} finally {
  // dir is the fresh OS-generated directory created above, never a user-supplied path.
  rmSync(dir, { recursive: true, force: true });
}
