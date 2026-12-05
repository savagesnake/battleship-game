import Phaser from 'phaser';
import { SHIP_SIZE } from '../game/fleet';
import type { PlacedShip } from '../schemas/ship';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { assetKey } from '../themes/assets';
import { cellTopLeft, fitShipArt, type GridLayout } from './boardLayout';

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
  const { colors, id, assets } = activeTheme();
  // Span along the ship and across it (the Carrier is 2 cells wide, SPEC §4.1).
  const along = SHIP_SIZE[ship.name].length * grid.cellSize;
  const across = SHIP_SIZE[ship.name].width * grid.cellSize;
  const length = along - inset * 2;
  const thickness = across - inset * 2;
  const horizontal = ship.orientation === 'horizontal';
  const { x, y } = cellTopLeft(grid, ship.start);
  const centreX = x + (horizontal ? along : across) / 2;
  const centreY = y + (horizontal ? across : along) / 2;

  // Sunk ships use the theme's damaged art when it has some (no tint); otherwise the intact art, tinted.
  const sunkKey = assetKey(id, 'shipSunk', ship.name);
  const useSunkArt = sunk && scene.textures.exists(sunkKey);
  const key = useSunkArt ? sunkKey : assetKey(id, 'ship', ship.name);
  if (scene.textures.exists(key)) {
    // Art is drawn horizontal (bow right). Keep its proportions, sized by the theme's fit, then rotate.
    const image = scene.add.image(centreX, centreY, key);
    const size = fitShipArt(image.width, image.height, length, thickness, assets.shipArtFit);
    image.setDisplaySize(size.width, size.height);
    if (!horizontal) image.setAngle(90);
    if (sunk && !useSunkArt) image.setTint(colors.shipSunk);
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
