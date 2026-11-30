import Phaser from 'phaser';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';

export interface ButtonOptions {
  x: number;
  y: number;
  label: string;
  enabled: boolean;
  /** Small secondary line under the label, e.g. "Coming soon". */
  badge?: string | undefined;
  onClick?: (() => void) | undefined;
  /** 'small' for the compact placement buttons. */
  size?: 'normal' | 'small' | 'tiny' | undefined;
  /** Outlined to show the current choice (e.g. the active theme). */
  selected?: boolean | undefined;
}

/** Flat rectangle button. Disabled buttons are not interactive at all, so they can't feel half-working. */
export function drawButton(scene: Phaser.Scene, options: ButtonOptions): Phaser.GameObjects.Container {
  const { x, y, label, enabled, badge, onClick, size = 'normal', selected = false } = options;
  const { colors, fonts } = activeTheme();
  const { sizes } = tokens;
  const width = { normal: sizes.buttonWidth, small: sizes.smallButtonWidth, tiny: sizes.tinyButtonWidth }[size];
  const height = { normal: sizes.buttonHeight, small: sizes.smallButtonHeight, tiny: sizes.tinyButtonHeight }[size];
  const fontSize = size === 'tiny' ? fonts.labelSize : fonts.buttonSize;

  const background = scene.add.rectangle(
    0,
    0,
    width,
    height,
    enabled ? colors.buttonFill : colors.buttonFillDisabled,
  );

  if (selected) background.setStrokeStyle(sizes.selectedStroke, Phaser.Display.Color.HexStringToColor(colors.badge).color);

  const labelText = scene.add
    .text(0, 0, label, {
      fontFamily: fonts.family,
      fontSize,
      color: enabled ? colors.buttonText : colors.buttonTextDisabled,
    })
    .setOrigin(0.5);

  const children: Phaser.GameObjects.GameObject[] = [background, labelText];

  if (badge !== undefined) {
    const badgeText = scene.add
      .text(0, 0, badge, {
        fontFamily: fonts.family,
        fontSize: fonts.badgeSize,
        color: colors.badge,
      })
      .setOrigin(0.5, 0);
    // Stack label and badge as one block, centred vertically in the button.
    const blockHeight = labelText.height + badgeText.height;
    labelText.setY(-blockHeight / 2 + labelText.height / 2);
    badgeText.setY(labelText.y + labelText.height / 2);
    children.push(badgeText);
  }

  if (enabled) {
    background.setInteractive({ useHandCursor: true });
    background.on('pointerover', () => background.setFillStyle(colors.buttonFillHover));
    background.on('pointerout', () => background.setFillStyle(colors.buttonFill));
    // Stop the click here so scene-wide handlers (e.g. firing at the grid underneath) don't also see it.
    background.on('pointerup', (_p: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation();
      onClick?.();
    });
  }

  return scene.add.container(x, y, children);
}
