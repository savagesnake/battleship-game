import Phaser from 'phaser';
import { SHIP_SIZE } from '../game/fleet';
import type { ThemeId } from '../schemas/theme';
import { tokens } from '../theme';
import { activeTheme, THEMES } from '../themes/activeTheme';
import type { Rect } from './boardLayout';
import { onPress } from './drawButton';
import { drawOcean } from './drawOcean';
import { drawShipIcon } from './drawShip';
import { drawText } from './drawText';
import { reducedMotion } from './motion';

/** Theme choice (SPEC §8.1): that theme's flagship on its own moving sea, outlined when it's the current one. */
export function drawThemeCard(
  scene: Phaser.Scene,
  rect: Rect,
  themeId: ThemeId,
  options: { selected: boolean; onClick: () => void },
): Phaser.GameObjects.GameObject[] {
  const theme = THEMES[themeId];
  const { colors } = activeTheme();
  const { selected, onClick } = options;
  const centreX = rect.x + rect.width / 2;
  const footer = tokens.spacing.sectionTitleHeight;
  const sea = { ...rect, height: rect.height - footer };

  const ocean = drawOcean(scene, sea, tokens.sizes.cellSizeTall, { theme, offset: themeId.length * 9 });
  const unit = Math.min((sea.width * 0.72) / SHIP_SIZE.Carrier.length, (sea.height * 0.8) / SHIP_SIZE.Carrier.width);
  const flagship = drawShipIcon(scene, centreX, sea.y + sea.height / 2, 'Carrier', { unit, theme });
  if (flagship && !reducedMotion()) {
    scene.tweens.add({ targets: flagship, angle: { from: -1.2, to: 1.2 }, duration: 2300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }
  const bar = scene.add.rectangle(rect.x, sea.y + sea.height, rect.width, footer, colors.surfaceRaised).setOrigin(0);
  const name = drawText(scene, centreX, sea.y + sea.height + footer / 2, theme.label, {
    size: 'smallButtonSize',
    strong: true,
    color: selected ? colors.accentText : colors.text,
  });
  const frame = scene.add.graphics();
  const paint = (hover: boolean) => {
    frame.clear();
    if (selected) frame.lineStyle(7, colors.accent, 0.25).strokeRect(rect.x - 3, rect.y - 3, rect.width + 6, rect.height + 6);
    frame
      .lineStyle(2, selected || hover ? colors.accent : colors.edge, selected ? 1 : 0.75)
      .strokeRect(rect.x, rect.y, rect.width, rect.height);
  };
  paint(false);

  const hit = scene.add.rectangle(rect.x, rect.y, rect.width, rect.height, 0x000000, 0).setOrigin(0).setInteractive({ useHandCursor: true });
  hit.on('pointerover', () => paint(true));
  hit.on('pointerout', () => paint(false));
  onPress(hit, onClick);
  return [ocean, ...(flagship ? [flagship] : []), bar, name, frame, hit];
}
