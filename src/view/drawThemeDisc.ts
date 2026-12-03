import Phaser from 'phaser';
import type { ThemeId } from '../schemas/theme';
import { tokens } from '../theme';
import { SHIP_SIZE } from '../game/fleet';
import { activeTheme, THEMES } from '../themes/activeTheme';
import { assetKey, uiArtKey } from '../themes/assets';
import { fitShipArt, type Point } from './boardLayout';

export interface ThemeDiscOptions {
  centre: Point;
  labelAt: Point;
  themeId: ThemeId;
  selected: boolean;
  onClick: () => void;
}

/**
 * Round theme selector (SPEC §8.1): a riveted metal disc in that theme's own colours with its flagship
 * inside, the theme's name underneath, and a glow ring in its accent colour when selected.
 */
export function drawThemeDisc(scene: Phaser.Scene, options: ThemeDiscOptions): Phaser.GameObjects.Container {
  const { centre, labelAt, themeId, selected, onClick } = options;
  const theme = THEMES[themeId];
  const current = activeTheme();
  const { discRadius: r, rivetRadius, glowWidth } = tokens.sizes;
  const objects: Phaser.GameObjects.GameObject[] = [];
  const g = scene.add.graphics();
  objects.push(g);

  const art = uiArtKey(themeId, selected ? 'discSelected' : 'disc');
  const paint = (hover: boolean) => {
    g.clear();
    if (selected || hover) {
      // Soft glow: a few widening rings that fade out.
      for (let i = 3; i >= 1; i--) {
        g.lineStyle(glowWidth * i, theme.colors.accent, (selected ? 0.18 : 0.1) / i).strokeCircle(centre.x, centre.y, r + glowWidth * i * 0.6);
      }
      g.lineStyle(2, theme.colors.accent, selected ? 1 : 0.6).strokeCircle(centre.x, centre.y, r + 2);
    }
    if (scene.textures.exists(art)) return;
    g.fillStyle(theme.colors.plateShadow, 1).fillCircle(centre.x, centre.y, r);
    g.fillStyle(theme.colors.plate, 1).fillCircle(centre.x, centre.y, r - 3);
    g.fillStyle(theme.colors.plateHighlight, 0.35).fillCircle(centre.x, centre.y - 3, r - 6);
    g.fillStyle(theme.colors.frame, 1).fillCircle(centre.x, centre.y, r - 11);
    g.lineStyle(1, theme.colors.plateHighlight, 0.5).strokeCircle(centre.x, centre.y, r - 11);
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 * i) / 8 + Math.PI / 8;
      const rx = centre.x + Math.cos(angle) * (r - 6.5);
      const ry = centre.y + Math.sin(angle) * (r - 6.5);
      g.fillStyle(theme.colors.rivet, 1).fillCircle(rx, ry, rivetRadius * 0.8);
    }
  };
  paint(false);

  if (scene.textures.exists(art)) {
    objects.unshift(scene.add.image(centre.x, centre.y, art).setDisplaySize(r * 2, r * 2));
  }

  // The theme's flagship inside the disc.
  const shipKey = assetKey(themeId, 'ship', 'Carrier');
  if (scene.textures.exists(shipKey)) {
    // Keep the flagship art's own proportions within a 5 × 2 box inside the disc.
    const { length, width } = SHIP_SIZE.Carrier;
    const boxLength = (r - 13) * 2;
    const flagship = scene.add.image(centre.x, centre.y, shipKey);
    const size = fitShipArt(flagship.width, flagship.height, boxLength, (boxLength * width) / length);
    objects.push(flagship.setDisplaySize(size.width, size.height));
  }

  const name = current.fonts.uppercase ? theme.label.toUpperCase() : theme.label;
  objects.push(
    scene.add
      .text(labelAt.x, labelAt.y, name, {
        fontFamily: current.fonts.family,
        fontSize: current.fonts.buttonSize,
        fontStyle: current.fonts.strongWeight,
        color: current.colors.buttonText,
      })
      .setOrigin(0.5)
      .setShadow(0, 2, current.colors.textShadow, 2),
  );

  const hit = scene.add.circle(centre.x, centre.y, r + glowWidth, 0x000000, 0).setInteractive({ useHandCursor: true });
  hit.on('pointerover', () => paint(true));
  hit.on('pointerout', () => paint(false));
  hit.on('pointerup', (_p: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
    event.stopPropagation();
    onClick();
  });
  objects.push(hit);

  return scene.add.container(0, 0, objects);
}
