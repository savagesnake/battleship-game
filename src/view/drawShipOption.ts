import Phaser from 'phaser';
import { SHIP_LENGTH } from '../game/fleet';
import type { ShipName } from '../schemas/ship';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { assetKey } from '../themes/assets';
import type { Rect } from './boardLayout';

export type ShipOptionState = 'selected' | 'available' | 'placed';

/** One row of the ship picker: name on the left, one square per cell of length on the right. */
export function drawShipOption(
  scene: Phaser.Scene,
  row: Rect,
  name: ShipName,
  state: ShipOptionState,
  onClick: () => void,
): Phaser.GameObjects.Container {
  const { colors, fonts, text, id } = activeTheme();
  const { sizes } = tokens;
  const displayName = text.shipNames[name];
  const fill = { selected: colors.pickerSelected, available: colors.pickerAvailable, placed: colors.pickerPlaced }[state];
  const inset = sizes.pickerRowInset;
  const midY = row.y + row.height / 2;

  const background = scene.add
    .rectangle(row.x, row.y + inset, row.width, row.height - inset * 2, fill)
    .setOrigin(0)
    .setInteractive({ useHandCursor: true });
  background.on('pointerup', onClick);

  const label = scene.add
    .text(row.x + sizes.pickerPadding, midY, state === 'placed' ? text.placed(displayName) : displayName, {
      fontFamily: fonts.family,
      fontSize: fonts.labelSize,
      color: state === 'placed' ? colors.pickerTextPlaced : colors.pickerText,
    })
    .setOrigin(0, 0.5);

  const length = SHIP_LENGTH[name];
  const right = row.x + row.width - sizes.pickerPadding;
  const fadedAlpha = state === 'placed' ? sizes.placedAlpha : 1;
  const key = assetKey(id, 'ship', name);

  // Ship sprite when the theme has one; otherwise one small square per cell of length.
  const icon: Phaser.GameObjects.GameObject[] = scene.textures.exists(key)
    ? [
        scene.add
          .image(right, midY, key)
          .setOrigin(1, 0.5)
          .setDisplaySize(sizes.pickerShipHeight * length, sizes.pickerShipHeight)
          .setAlpha(fadedAlpha),
      ]
    : Array.from({ length }, (_, i) => {
        const step = sizes.pickerSquareSize + sizes.pickerSquareGap;
        const left = right - length * step + sizes.pickerSquareGap;
        return scene.add
          .rectangle(left + i * step, midY, sizes.pickerSquareSize, sizes.pickerSquareSize, colors.ship)
          .setOrigin(0, 0.5)
          .setAlpha(fadedAlpha);
      });

  return scene.add.container(0, 0, [background, label, ...icon]);
}
