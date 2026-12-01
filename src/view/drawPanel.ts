import Phaser from 'phaser';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { uiArtKey } from '../themes/assets';
import type { Rect } from './boardLayout';

/**
 * Framed panel (SPEC §8): dark translucent fill, a rust (Classic) or brass (Pirate) edge, an inner
 * bevel line and rivets at the corners and along the edges. Uses the theme's panel art as a
 * nine-slice when supplied.
 */
export function drawPanel(
  scene: Phaser.Scene,
  rect: Rect,
  options: { fillAlpha?: number } = {},
): Phaser.GameObjects.GameObject[] {
  const { colors, id } = activeTheme();
  const { frameWidth, frameAlpha, rivetRadius, bevel } = tokens.sizes;
  const artKey = uiArtKey(id, 'panel');
  if (scene.textures.exists(artKey)) {
    return [
      scene.add
        .nineslice(rect.x + rect.width / 2, rect.y + rect.height / 2, artKey, undefined, rect.width, rect.height, 24, 24, 24, 24),
    ];
  }

  const g = scene.add.graphics();
  g.fillStyle(colors.frame, options.fillAlpha ?? frameAlpha).fillRect(rect.x, rect.y, rect.width, rect.height);
  g.lineStyle(frameWidth, colors.frameEdge, 1).strokeRect(rect.x, rect.y, rect.width, rect.height);
  g.lineStyle(1, colors.plateShadow, 1).strokeRect(rect.x + frameWidth, rect.y + frameWidth, rect.width - frameWidth * 2, rect.height - frameWidth * 2);
  g.lineStyle(1, colors.plateHighlight, 0.25)
    .strokeRect(rect.x + frameWidth + 2, rect.y + frameWidth + 2, rect.width - frameWidth * 2 - 4, rect.height - frameWidth * 2 - 4);

  // Rivets at the corners and spaced along each edge.
  const inset = frameWidth + bevel + rivetRadius;
  const xs = spaced(rect.x + inset, rect.x + rect.width - inset);
  const ys = spaced(rect.y + inset, rect.y + rect.height - inset);
  const points = [
    ...xs.flatMap((x) => [[x, rect.y + inset], [x, rect.y + rect.height - inset]]),
    ...ys.slice(1, -1).flatMap((y) => [[rect.x + inset, y], [rect.x + rect.width - inset, y]]),
  ];
  for (const [x = 0, y = 0] of points) {
    g.fillStyle(colors.plateShadow, 1).fillCircle(x + 0.6, y + 0.8, rivetRadius);
    g.fillStyle(colors.rivet, 0.9).fillCircle(x, y, rivetRadius);
  }
  return [g];
}

/** Evenly spaced positions from `from` to `to` (inclusive), roughly every 70 px. */
function spaced(from: number, to: number): number[] {
  const count = Math.max(1, Math.round((to - from) / 70));
  return Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count);
}
