import Phaser from 'phaser';
import { SHIP_LENGTH } from '../game/fleet';
import type { ShipName } from '../schemas/ship';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { assetKey } from '../themes/assets';
import type { Rect } from './boardLayout';
import { createPlate, type PlateState } from './drawPlate';

export type ShipOptionState = 'selected' | 'available' | 'placed';

const PLATE_STATE: Record<ShipOptionState, PlateState> = { selected: 'selected', available: 'normal', placed: 'disabled' };

/** One plate row of the ship picker: name on the left, the ship (or one square per cell) on the right. */
export function drawShipOption(
  scene: Phaser.Scene,
  row: Rect,
  name: ShipName,
  state: ShipOptionState,
  onClick: () => void,
): Phaser.GameObjects.Container {
  const { colors, fonts, text, id } = activeTheme();
  const { sizes } = tokens;
  const caps = (s: string) => (fonts.uppercase ? s.toUpperCase() : s);
  const displayName = text.shipNames[name];
  const inset = sizes.pickerRowInset;
  const width = row.width;
  const height = row.height - inset * 2;
  const centreX = row.x + width / 2;
  const midY = row.y + row.height / 2;

  const plate = createPlate(scene, width, height, PLATE_STATE[state]);
  for (const part of plate.objects) (part as Phaser.GameObjects.Graphics).setPosition(centreX, midY);

  const label = scene.add
    .text(row.x + sizes.pickerPadding, midY, caps(state === 'placed' ? text.placed(displayName) : displayName), {
      fontFamily: fonts.family,
      fontStyle: fonts.strongWeight,
      fontSize: fonts.labelSize,
      color: state === 'placed' ? colors.pickerTextPlaced : colors.pickerText,
    })
    .setOrigin(0, 0.5)
    .setShadow(0, 1, colors.textShadow, 1);

  const length = SHIP_LENGTH[name];
  const right = row.x + width - sizes.pickerPadding;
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

  // Every row stays clickable: picking a placed ship back up is how it's moved (SPEC §4.3).
  const hit = scene.add.rectangle(centreX, midY, width, height, 0x000000, 0).setInteractive({ useHandCursor: true });
  hit.on('pointerover', () => state !== 'selected' && plate.setState('hover'));
  hit.on('pointerout', () => plate.setState(PLATE_STATE[state]));
  hit.on('pointerup', onClick);

  return scene.add.container(0, 0, [...plate.objects, label, ...icon, hit]);
}
