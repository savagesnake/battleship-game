import { describe, expect, it } from 'vitest';
import { ThemeIdSchema } from './theme';

describe('ThemeIdSchema', () => {
  it('accepts classic', () => {
    expect(ThemeIdSchema.safeParse('classic').success).toBe(true);
  });

  it.each([['Classic'], ['neon'], [''], [null], [1]])('rejects %o', (value) => {
    expect(ThemeIdSchema.safeParse(value).success).toBe(false);
  });
});
