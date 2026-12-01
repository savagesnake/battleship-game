import { describe, expect, it } from 'vitest';
import { THEMES } from './activeTheme';

/** Every string a theme can show: plain strings, nested records, and the output of text functions. */
function playerFacingStrings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (typeof value === 'function') {
    // Text functions take ship names, coordinates, arrows or stats; sample arguments are enough to see the wording.
    const sampleStats = { shots: 1, hits: 1, accuracy: 1 };
    return [String((value as (...args: unknown[]) => unknown)('Sample', sampleStats, '100%'))];
  }
  if (value && typeof value === 'object') return Object.values(value).flatMap(playerFacingStrings);
  return [];
}

describe('game name (SPEC §1)', () => {
  it.each(Object.values(THEMES).map((theme) => [theme.id, theme] as const))(
    '%s theme never shows "Battleship" as a name',
    (_id, theme) => {
      const strings = [theme.label, ...playerFacingStrings(theme.text)];
      expect(strings.length).toBeGreaterThan(40);
      for (const s of strings) expect(s.toLowerCase()).not.toContain('battleship');
    },
  );
});
