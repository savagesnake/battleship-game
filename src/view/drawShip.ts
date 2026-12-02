import Phaser from 'phaser';
import { SHIP_SIZE } from '../game/fleet';
import type { PlacedShip } from '../schemas/ship';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { assetKey } from '../themes/assets';
import { cellTopLeft, type GridLayout } from './boardLayout';

/**
 * One shape for the whole ship (SPEC §8). Uses the theme's sprite when loaded, rotated for vertical
 * ships and tinted when sunk; falls back to a flat rectangle if the art is missing.
 */
export function drawShip(
  scene: Phaser.Scene,
  grid: GridLayout,
  ship: PlacedShip,
  sunk: boolean,
  revealed = false,
): Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle {
  const inset = tokens.sizes.shipInset;
  const { colors, id } = activeTheme();
  // Span along the ship and across it (the Carrier is 2 cells wide, SPEC §4.1).
  const along = SHIP_SIZE[ship.name].length * grid.cellSize;
  const across = SHIP_SIZE[ship.name].width * grid.cellSize;
  const length = along - inset * 2;
  const thickness = across - inset * 2;
  const horizontal = ship.orientation === 'horizontal';
  const { x, y } = cellTopLeft(grid, ship.start);
  const centreX = x + (horizontal ? along : across) / 2;
  const centreY = y + (horizontal ? across : along) / 2;

  const key = assetKey(id, 'ship', ship.name);
  if (scene.textures.exists(key)) {
    // Art is drawn horizontal (bow right); size it along its own length, then rotate into place.
    const image = scene.add.image(centreX, centreY, key).setDisplaySize(length, thickness);
    if (!horizontal) image.setAngle(90);
    if (sunk) image.setTint(colors.shipSunk);
    // Revealed after the game: faded, so it reads differently from ships actually sunk.
    if (revealed) image.setAlpha(tokens.sizes.revealedAlpha);
    return image;
  }

  return scene.add
    .rectangle(
      centreX,
      centreY,
      horizontal ? length : thickness,
      horizontal ? thickness : length,
      sunk ? colors.shipSunk : colors.ship,
    )
    .setAlpha(revealed ? tokens.sizes.revealedAlpha : 1);
}
