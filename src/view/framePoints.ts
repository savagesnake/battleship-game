import type { ThemeShape } from '../themes/types';
import type { Point, Rect } from './boardLayout';

const ROUND_STEPS = 6;

/**
 * Outline of a panel or button, clockwise from the top-left. `cut` slices the top-left and bottom-right
 * corners, like the logo's steel plate; `round` rounds all four.
 */
export function framePoints(rect: Rect, shape: ThemeShape): Point[] {
  const { x, y, width, height } = rect;
  const right = x + width;
  const bottom = y + height;
  const r = Math.min(shape.radius, width / 2, height / 2);
  if (shape.corner === 'cut') {
    return [
      { x: x + r, y },
      { x: right, y },
      { x: right, y: bottom - r },
      { x: right - r, y: bottom },
      { x, y: bottom },
      { x, y: y + r },
    ];
  }
  const arc = (cx: number, cy: number, from: number): Point[] =>
    Array.from({ length: ROUND_STEPS + 1 }, (_, i) => {
      const angle = from + ((Math.PI / 2) * i) / ROUND_STEPS;
      return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r };
    });
  return [
    ...arc(x + r, y + r, Math.PI),
    ...arc(right - r, y + r, Math.PI * 1.5),
    ...arc(right - r, bottom - r, 0),
    ...arc(x + r, bottom - r, Math.PI / 2),
  ];
}
