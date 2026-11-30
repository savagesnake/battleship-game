import { describe, expect, it } from 'vitest';
import { ThemeIdSchema } from './theme';

describe('ThemeIdSchema', () => {
  it.each(['classic', 'pirate'])('accepts %s', (id) => {
    expect(ThemeIdSchema.safeParse(id).success).toBe(true);
  });

  it.each([['Classic'], ['Pirate'], ['neon'], [''], [null], [1]])('rejects %o', (value) => {
    expect(ThemeIdSchema.safeParse(value).success).toBe(false);
  });
});
