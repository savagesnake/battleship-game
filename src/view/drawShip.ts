import Phaser from 'phaser';
import { SHIP_SIZE } from '../game/fleet';
import type { ShipName, PlacedShip } from '../schemas/ship';
import type { ShipView } from '../game/boardCells';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { assetKey } from '../themes/assets';
import type { VisualTheme } from '../themes/types';
import { cellTopLeft, fitShipArt, type GridLayout } from './boardLayout';
import { frameOutline } from './frameOutline';
import { reducedMotion } from './motion';

/** Centre and size of the block of cells a ship covers. */
function shipBox(grid: GridLayout, ship: PlacedShip) {
  const { length, width } = SHIP_SIZE[ship.name];
  const horizontal = ship.orientation === 'horizontal';
  const along = length * grid.cellSize;
  const across = width * grid.cellSize;
  const { x, y } = cellTopLeft(grid, ship.start);
  const boxWidth = horizontal ? along : across;
  const boxHeight = horizontal ? across : along;
  return { x: x + boxWidth / 2, y: y + boxHeight / 2, width: boxWidth, height: boxHeight, along, across, horizontal };
}

type Hull = Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle;

/** The hull alone, centred on (0, 0): the theme's sprite, or a flat rectangle if the art is missing. */
function hull(scene: Phaser.Scene, ship: PlacedShip, along: number, across: number, sunk: boolean): Hull {
  const { colors, id, assets } = activeTheme();
  const inset = tokens.sizes.shipInset;
  const length = along - inset * 2;
  const thickness = across - inset * 2;
  // Sunk ships use the theme's damaged art when it has some (no tint); otherwise the intact art, tinted.
  const sunkKey = assetKey(id, 'shipSunk', ship.name);
  const useSunkArt = sunk && scene.textures.exists(sunkKey);
  const key = useSunkArt ? sunkKey : assetKey(id, 'ship', ship.name);
  const angle = ship.orientation === 'horizontal' ? 0 : 90;
  if (!scene.textures.exists(key)) {
    return scene.add.rectangle(0, 0, length, thickness, sunk ? colors.shipSunk : colors.ship).setAngle(angle);
  }
  // Art is drawn horizontal (bow right). Keep its proportions, sized by the theme's fit, then rotate.
  const image = scene.add.image(0, 0, key);
  const size = fitShipArt(image.width, image.height, length, thickness, assets.shipArtFit);
  image.setDisplaySize(size.width, size.height).setAngle(angle);
  if (sunk && !useSunkArt) image.setTint(colors.shipSunk);
  return image;
}

/**
 * A ship on the board (SPEC §8): a faint outline of the cells it covers, a shadow on the water, and the
 * hull, which rocks gently while afloat.
 */
export function drawShip(scene: Phaser.Scene, grid: GridLayout, view: ShipView): Phaser.GameObjects.Container {
  const { ship, sunk, revealed = false } = view;
  const { colors, shape } = activeTheme();
  const box = shipBox(grid, ship);

  const footprint = scene.add.graphics();
  const outline = frameOutline(
    { x: -box.width / 2 + 2, y: -box.height / 2 + 2, width: box.width - 4, height: box.height - 4 },
    { ...shape, radius: grid.cellSize * 0.22 },
  );
  const footprintColor = sunk ? colors.fire : colors.foam;
  footprint
    .fillStyle(sunk ? colors.background : footprintColor, sunk ? 0.4 : 0.1)
    .fillPoints(outline, true)
    .lineStyle(1.25, footprintColor, sunk ? 0.55 : 0.4)
    .strokePoints(outline, true, true);

  const body = hull(scene, ship, box.along, box.across, sunk);
  const root = scene.add.container(box.x, box.y, [footprint]);
  if (body instanceof Phaser.GameObjects.Image) {
    const shadow = hull(scene, ship, box.along, box.across, false) as Phaser.GameObjects.Image;
    root.add(
      shadow
        .setPosition(grid.cellSize * 0.07, grid.cellSize * 0.1)
        .setTint(colors.background)
        .setTintMode(Phaser.TintModes.FILL)
        .setAlpha(0.45),
    );
  }
  root.add(body);
  if (revealed) root.setAlpha(tokens.alphas.revealedAlpha);
  if (!sunk && !revealed && !reducedMotion()) {
    const angle = body.angle;
    // Each ship rocks at its own pace so the fleet doesn't move in step.
    const duration = 1900 + (ship.start.row * 7 + ship.start.col * 13) % 9 * 130;
    const rock = scene.tweens.add({
      targets: body,
      angle: { from: angle - 0.7, to: angle + 0.7 },
      y: { from: -0.8, to: 0.8 },
      duration,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut',
    });
    root.once('destroy', () => rock.remove());
  }
  return root;
}

/** See-through ship under the pointer while placing (SPEC §4.3). */
export function drawGhostShip(scene: Phaser.Scene, grid: GridLayout, ship: PlacedShip): Phaser.GameObjects.Container {
  const box = shipBox(grid, ship);
  return scene.add
    .container(box.x, box.y, [hull(scene, ship, box.along, box.across, false)])
    .setAlpha(tokens.alphas.ghostAlpha);
}

/** Ship art for lists and cards, always kept inside its box; null when the theme's art is missing. */
export function drawShipIcon(
  scene: Phaser.Scene,
  x: number,
  y: number,
  name: ShipName,
  options: { unit: number; sunk?: boolean; theme?: VisualTheme },
): Phaser.GameObjects.Image | null {
  const { unit, sunk = false, theme = activeTheme() } = options;
  const sunkKey = assetKey(theme.id, 'shipSunk', name);
  const key = sunk && scene.textures.exists(sunkKey) ? sunkKey : assetKey(theme.id, 'ship', name);
  if (!scene.textures.exists(key)) return null;
  const { length, width } = SHIP_SIZE[name];
  const image = scene.add.image(x, y, key);
  const size = fitShipArt(image.width, image.height, unit * length, unit * width);
  return image.setDisplaySize(size.width, size.height);
}
