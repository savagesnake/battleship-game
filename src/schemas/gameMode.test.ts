import { describe, expect, it } from 'vitest';
import { GameModeSchema } from './gameMode';

describe('GameModeSchema', () => {
  it('accepts vsComputer', () => {
    expect(GameModeSchema.safeParse('vsComputer').success).toBe(true);
  });

  it.each([['vsPlayer'], ['hotSeat'], [''], [null], [undefined], [1], ['VSCOMPUTER']])(
    'rejects %o',
    (value) => {
      expect(GameModeSchema.safeParse(value).success).toBe(false);
    },
  );
});
