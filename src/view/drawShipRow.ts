import Phaser from 'phaser';
import { playSound } from '../audio/playSound';
import { SHIP_SIZE } from '../game/fleet';
import type { ShipName } from '../schemas/ship';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import type { Rect } from './boardLayout';
import { onPress } from './drawButton';
import { drawShipIcon } from './drawShip';
import { drawText } from './drawText';
import { frameOutline } from './frameOutline';

export type ShipRowState = 'selected' | 'available' | 'placed';

export interface ShipRowView {
  root: Phaser.GameObjects.Container;
  setState: (state: ShipRowState) => void;
}

/** One ship in the placement list: name, its length in cells, and its art (SPEC §4.3). */
export function drawShipRow(scene: Phaser.Scene, row: Rect, name: ShipName, onClick: () => void): ShipRowView {
  const { colors, shape, text } = activeTheme();
  const { sizes, timings, alphas } = tokens;
  const { length, width: thick } = SHIP_SIZE[name];
  const roomy = row.height >= sizes.pickerRowHeight;
  const points = frameOutline({ x: -row.width / 2, y: -row.height / 2, width: row.width, height: row.height }, shape);
  const left = -row.width / 2 + sizes.pickerPadding;
  const right = row.width / 2 - sizes.pickerPadding;

  const face = scene.add.graphics();
  const label = drawText(scene, left, roomy ? -12 : 0, text.shipNames[name], { size: 'sectionTitleSize', strong: true, origin: [0, 0.5] });
  const pips = scene.add.graphics();
  const pipsAt = roomy ? { x: left, y: 14 } : { x: left + row.width * 0.39, y: -sizes.pipSize / 2 };
  const placed = drawText(scene, pipsAt.x + length * (sizes.pipSize + 4) + 10, pipsAt.y + sizes.pipSize / 2, text.placed, {
    size: 'labelSize',
    origin: [0, 0.5],
    color: colors.textMuted,
  });
  // One scale for every row, set by the two-wide Carrier, so the ships stay in proportion.
  const unit = Math.min((row.height - sizes.pickerPadding) / 2, (row.width * 0.42) / 5);
  const icon = drawShipIcon(scene, right, 0, name, { unit })?.setOrigin(1, 0.5);
  const root = scene.add.container(row.x + row.width / 2, row.y + row.height / 2, [face, label, pips, placed, ...(icon ? [icon] : [])]);

  let state: ShipRowState = 'available';
  let hover = false;
  const paint = () => {
    const selected = state === 'selected';
    const dimmed = state === 'placed' && !hover;
    face
      .clear()
      .fillStyle(selected ? colors.accent : colors.surfaceRaised, selected ? 0.24 : dimmed ? 0.45 : 0.85)
      .fillPoints(points, true)
      .lineStyle(selected ? 2 : 1.25, selected || hover ? colors.accent : colors.edge, selected ? 1 : hover ? 0.8 : 0.4)
      .strokePoints(points, true, true);
    pips.clear();
    for (let i = 0; i < length; i++) {
      pips
        .fillStyle(selected ? colors.accent : colors.edge, dimmed ? alphas.placedAlpha : 1)
        .fillRect(pipsAt.x + i * (sizes.pipSize + 4), pipsAt.y - (thick - 1) * 3, sizes.pipSize, sizes.pipSize * (thick === 1 ? 1 : 1.8));
    }
    label.setColor(dimmed ? colors.textMuted : colors.text);
    placed.setVisible(state === 'placed');
    icon?.setAlpha(dimmed ? alphas.placedAlpha : 1);
  };

  // Every row stays clickable: picking a placed ship back up is how it's moved (SPEC §4.3).
  const hit = scene.add.rectangle(0, 0, row.width, row.height, 0x000000, 0).setInteractive({ useHandCursor: true });
  root.add(hit);
  hit.on('pointerover', () => {
    hover = true;
    paint();
    if (icon) scene.tweens.add({ targets: icon, x: right - 6, duration: timings.hoverMs });
  });
  hit.on('pointerout', () => {
    hover = false;
    paint();
    if (icon) scene.tweens.add({ targets: icon, x: right, duration: timings.hoverMs });
  });
  onPress(hit, () => {
    playSound(scene, 'click');
    onClick();
  });
  paint();

  return {
    root,
    setState: (next) => {
      state = next;
      paint();
    },
  };
}
