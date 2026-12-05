import { describe, expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { MODULES } from '../server/modules/index.ts';

const ROOT = join(import.meta.dir, '..');

describe('ISC-9 starter module registry', () => {
  test('preserves the 8 starter modules and adds the Cribbiler household module', () => {
    expect(MODULES.map((m) => m.id)).toEqual([
      'scriptorium',
      'owlery',
      'grocery',
      'calendar',
      'music',
      'pensieve',
      'tasks',
      'map',
      'cribbiler',
    ]);
  });

  test('excluded private modules and arcade proxy are removed from the starter tree', () => {
    const excludedModules = [
      'prayer',
      'devotions',
      'cycle',
      'christmas',
      'telly',
      'videos',
      'typing',
      'margins',
      'school',
      'copywork',
      'training',
      'gringotts',
    ];
    for (const id of excludedModules) {
      expect(existsSync(join(ROOT, 'server/modules', id)), `server/modules/${id}`).toBe(false);
    }
    expect(existsSync(join(ROOT, 'server/arcade.ts'))).toBe(false);
  });
});
