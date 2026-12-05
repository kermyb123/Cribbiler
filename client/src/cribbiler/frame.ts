import type { DisplayPrefs } from './model.ts';

export type FrameRotation = { index: number; photos: number; reminder: boolean; at: number };

/** A held photo pauses both progression and the between-photo task cadence. */
export function advanceFrame(
  rotation: FrameRotation,
  at: number,
  prefs: Pick<DisplayPrefs, 'slide' | 'taskEvery' | 'taskSeconds'>,
  hasTasks: boolean,
  held: boolean,
): FrameRotation {
  if (held) return rotation;
  const duration = rotation.reminder ? prefs.taskSeconds : prefs.slide;
  if (at - rotation.at < duration * 1000) return rotation;
  if (rotation.reminder) return { ...rotation, reminder: false, at };
  const photos = rotation.photos + 1;
  return {
    index: rotation.index + 1,
    photos,
    reminder: prefs.taskEvery > 0 && photos % prefs.taskEvery === 0 && hasTasks,
    at,
  };
}

/** Continue grants the displayed photo its full interval; held time never catches up. */
export function continueFrame(rotation: FrameRotation, at: number, index: number): FrameRotation {
  return { ...rotation, index: Math.max(0, index), at };
}
