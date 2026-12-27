import Phaser from 'phaser';
import { FLEET } from '../game/fleet';
import type { ShipStatus } from '../game/fleetStatus';
import type { ShipName } from '../schemas/ship';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import type { Rect } from './boardLayout';
import { drawShipIcon } from './drawShip';
import { drawText } from './drawText';

/** Strip of five ships under a board, showing which are still afloat (SPEC §5.2). Names appear when there's room. */
export class FleetRoster {
  private readonly slots = new Map<ShipName, { rect: Rect; root: Phaser.GameObjects.Container; sunk: boolean }>();

  constructor(private readonly scene: Phaser.Scene, rect: Rect) {
    // Slots are as wide as their ships are long, so the icons stay in proportion to each other.
    const weights = FLEET.map((ship) => ship.length + 1);
    const total = weights.reduce((sum, w) => sum + w, 0);
    let x = rect.x;
    FLEET.forEach(({ name }, i) => {
      const width = (rect.width * (weights[i] ?? 0)) / total;
      this.slots.set(name, { rect: { x, y: rect.y, width, height: rect.height }, root: scene.add.container(), sunk: false });
      x += width;
      this.paint(name);
    });
  }

  update(statuses: readonly ShipStatus[]): void {
    for (const { name, sunk } of statuses) {
      const slot = this.slots.get(name);
      if (!slot || slot.sunk === sunk) continue;
      slot.sunk = sunk;
      this.paint(name);
      this.scene.tweens.add({ targets: slot.root, alpha: { from: 0, to: 1 }, duration: tokens.timings.enterMs });
    }
  }

  private paint(name: ShipName): void {
    const slot = this.slots.get(name);
    if (!slot) return;
    const { rect, root, sunk } = slot;
    const { colors, text } = activeTheme();
    const { scene } = this;
    root.removeAll(true);
    const named = rect.height >= tokens.sizes.rosterHeight;
    const iconY = rect.y + rect.height * (named ? 0.37 : 0.5);
    const centre = rect.x + rect.width / 2;
    const length = FLEET.find((ship) => ship.name === name)?.length ?? 1;
    const unit = Math.min((rect.width - tokens.spacing.sectionGap) / length, rect.height * (named ? 0.28 : 0.45));
    const icon = drawShipIcon(scene, centre, iconY, name, { unit });
    if (icon) root.add(sunk ? icon.setTint(colors.previewInvalid).setAlpha(0.45) : icon);
    if (sunk) {
      const half = (unit * length) / 2 + 4;
      root.add(scene.add.graphics().lineStyle(2, colors.previewInvalid, 1).lineBetween(centre - half, iconY, centre + half, iconY));
    }
    if (named || !icon) {
      root.add(
        drawText(scene, centre, rect.y + rect.height * (icon ? 0.84 : 0.5), text.shipNames[name], {
          size: 'labelSize',
          color: sunk ? colors.textDisabled : colors.textMuted,
          maxWidth: rect.width - 4,
        }),
      );
    }
  }
}
