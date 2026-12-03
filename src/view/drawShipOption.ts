import Phaser from 'phaser';
import { FLEET, SHIP_SIZE } from '../game/fleet';
import type { ShipName } from '../schemas/ship';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { assetKey } from '../themes/assets';
import { fitShipArt, type Rect } from './boardLayout';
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

  const { length, width: thick } = SHIP_SIZE[name];
  const right = row.x + width - sizes.pickerPadding;
  const fadedAlpha = state === 'placed' ? sizes.placedAlpha : 1;
  const key = assetKey(id, 'ship', name);
  // One scale for every row, small enough that the widest ship (the 2-wide Carrier) fits the row,
  // so the icons stay in proportion to each other.
  const maxThick = Math.max(...FLEET.map((ship) => ship.width));
  const unit = Math.min(sizes.pickerShipHeight, (height - sizes.bevel * 2) / maxThick);

  // Ship sprite when the theme has one; otherwise a length × width block of small squares.
  const icon: Phaser.GameObjects.GameObject[] = scene.textures.exists(key)
    ? [
        (() => {
          const image = scene.add.image(right, midY, key).setOrigin(1, 0.5).setAlpha(fadedAlpha);
          const size = fitShipArt(image.width, image.height, unit * length, unit * thick);
          return image.setDisplaySize(size.width, size.height);
        })(),
      ]
    : Array.from({ length: length * thick }, (_, i) => {
        const step = sizes.pickerSquareSize + sizes.pickerSquareGap;
        const along = Math.floor(i / thick);
        const across = i % thick;
        const left = right - length * step + sizes.pickerSquareGap;
        const top = midY - (thick * step - sizes.pickerSquareGap) / 2;
        return scene.add
          .rectangle(left + along * step, top + across * step, sizes.pickerSquareSize, sizes.pickerSquareSize, colors.ship)
          .setOrigin(0, 0)
          .setAlpha(fadedAlpha);
      });

  // Every row stays clickable: picking a placed ship back up is how it's moved (SPEC §4.3).
  const hit = scene.add.rectangle(centreX, midY, width, height, 0x000000, 0).setInteractive({ useHandCursor: true });
  hit.on('pointerover', () => state !== 'selected' && plate.setState('hover'));
  hit.on('pointerout', () => plate.setState(PLATE_STATE[state]));
  hit.on('pointerup', onClick);

  return scene.add.container(0, 0, [...plate.objects, label, ...icon, hit]);
}
