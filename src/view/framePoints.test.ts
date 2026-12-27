import { describe, expect, it } from 'vitest';
import { framePoints } from './framePoints';

const rect = { x: 10, y: 20, width: 100, height: 40 };

describe('framePoints', () => {
  it('cuts the top-left and bottom-right corners only', () => {
    expect(framePoints(rect, { corner: 'cut', radius: 8 })).toEqual([
      { x: 18, y: 20 },
      { x: 110, y: 20 },
      { x: 110, y: 52 },
      { x: 102, y: 60 },
      { x: 10, y: 60 },
      { x: 10, y: 28 },
    ]);
  });

  it.each(['cut', 'round'] as const)('%s stays inside the rectangle, even when the radius is too big', (corner) => {
    for (const { x, y } of framePoints(rect, { corner, radius: 500 })) {
      expect(x).toBeGreaterThanOrEqual(10 - 1e-9);
      expect(x).toBeLessThanOrEqual(110 + 1e-9);
      expect(y).toBeGreaterThanOrEqual(20 - 1e-9);
      expect(y).toBeLessThanOrEqual(60 + 1e-9);
    }
  });
});
