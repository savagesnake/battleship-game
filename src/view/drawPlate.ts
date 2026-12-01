import Phaser from 'phaser';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { uiArtKey } from '../themes/assets';
import type { VisualTheme } from '../themes/types';

export type PlateState = 'normal' | 'hover' | 'disabled' | 'selected';

export interface Plate {
  /** Everything the plate draws, centred on (0, 0); add it to a container. */
  objects: Phaser.GameObjects.GameObject[];
  setState: (state: PlateState) => void;
}

/**
 * A riveted iron (Classic) or wooden (Pirate) plate behind buttons and rows (SPEC §8). Uses the
 * theme's plate art as a nine-slice when supplied; otherwise draws it: base, top highlight, bottom
 * shadow, border and four corner rivets. Hover and selected add an accent glow.
 */
export function createPlate(
  scene: Phaser.Scene,
  width: number,
  height: number,
  initial: PlateState = 'normal',
  theme: VisualTheme = activeTheme(),
): Plate {
  const { colors } = theme;
  const { bevel, rivetRadius, glowWidth } = tokens.sizes;
  const artKey = uiArtKey(theme.id, 'plate');
  const art = scene.textures.exists(artKey)
    ? scene.add.nineslice(0, 0, artKey, undefined, width, height, 16, 16, 16, 16)
    : null;
  const g = scene.add.graphics();
  const left = -width / 2;
  const top = -height / 2;

  const paint = (state: PlateState) => {
    g.clear();
    const dimmed = state === 'disabled';
    if (art) {
      art.setAlpha(dimmed ? 0.45 : 1);
    } else {
      const base = state === 'hover' ? mix(colors.plate, colors.plateHighlight, 0.25) : colors.plate;
      g.setAlpha(dimmed ? 0.5 : 1);
      g.fillStyle(base, 1).fillRect(left, top, width, height);
      g.fillStyle(colors.plateHighlight, 0.35).fillRect(left + bevel, top + bevel, width - bevel * 2, (height - bevel * 2) * 0.42);
      g.fillStyle(colors.plateShadow, 0.6).fillRect(left, top + height - bevel, width, bevel);
      g.lineStyle(2, colors.plateShadow, 1).strokeRect(left, top, width, height);
      g.lineStyle(1, colors.plateHighlight, 0.55).strokeRect(left + 2, top + 2, width - 4, height - 4);
      const inset = bevel + rivetRadius;
      if (height >= rivetRadius * 8) {
        for (const [rx, ry] of [
          [left + inset, top + inset],
          [left + width - inset, top + inset],
          [left + inset, top + height - inset],
          [left + width - inset, top + height - inset],
        ] as const) {
          g.fillStyle(colors.plateShadow, 1).fillCircle(rx + 0.6, ry + 0.8, rivetRadius);
          g.fillStyle(colors.rivet, 1).fillCircle(rx, ry, rivetRadius);
        }
      }
    }
    if (state === 'hover' || state === 'selected') {
      const strength = state === 'selected' ? 1 : 0.6;
      g.lineStyle(glowWidth, colors.accent, 0.35 * strength).strokeRect(left - 3, top - 3, width + 6, height + 6);
      g.lineStyle(2, colors.accent, strength).strokeRect(left - 1, top - 1, width + 2, height + 2);
    }
  };

  paint(initial);
  return { objects: art ? [art, g] : [g], setState: paint };
}

/** Blend two 0xRRGGBB colours; t = 0 gives `a`, t = 1 gives `b`. */
export function mix(a: number, b: number, t: number): number {
  const channel = (shift: number) => {
    const ca = (a >> shift) & 0xff;
    const cb = (b >> shift) & 0xff;
    return Math.round(ca + (cb - ca) * t) << shift;
  };
  return channel(16) | channel(8) | channel(0);
}
