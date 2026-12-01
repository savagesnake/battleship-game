import Phaser from 'phaser';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { createPlate } from './drawPlate';
import { fitText } from './fitText';

export interface ButtonOptions {
  x: number;
  y: number;
  label: string;
  enabled: boolean;
  /** Short tag shown after the label in the theme's "coming soon" colour, e.g. "(Coming soon)". */
  badge?: string | undefined;
  onClick?: (() => void) | undefined;
  /** 'small' for the compact placement buttons, 'tiny' for title-line buttons. */
  size?: 'normal' | 'small' | 'tiny' | undefined;
  /** Shows the current choice with the accent glow (e.g. the active theme). */
  selected?: boolean | undefined;
  /** Overrides the size's width, e.g. to fill the menu panel. */
  width?: number | undefined;
}

/**
 * Plate button (SPEC §8): riveted plate, label in the theme's strong font. Disabled buttons aren't
 * interactive at all, so they can't feel half-working.
 */
export function drawButton(scene: Phaser.Scene, options: ButtonOptions): Phaser.GameObjects.Container {
  const { x, y, label, enabled, badge, onClick, size = 'normal', selected = false } = options;
  const { colors, fonts } = activeTheme();
  const { sizes } = tokens;
  const width = options.width ?? { normal: sizes.buttonWidth, small: sizes.smallButtonWidth, tiny: sizes.tinyButtonWidth }[size];
  const height = { normal: sizes.buttonHeight, small: sizes.smallButtonHeight, tiny: sizes.tinyButtonHeight }[size];
  const fontSize = size === 'tiny' ? fonts.labelSize : fonts.buttonSize;
  const caps = (s: string) => (fonts.uppercase ? s.toUpperCase() : s);
  const restState = !enabled ? 'disabled' : selected ? 'selected' : 'normal';

  const plate = createPlate(scene, width, height, restState);
  const textStyle = { fontFamily: fonts.family, fontStyle: fonts.strongWeight, fontSize };
  const labelText = scene.add
    .text(0, 0, caps(label), { ...textStyle, color: enabled ? colors.buttonText : colors.buttonTextDisabled })
    .setOrigin(0.5)
    .setShadow(0, 2, colors.textShadow, 2);
  const children: Phaser.GameObjects.GameObject[] = [...plate.objects, labelText];

  // Inline tag after the label, as in "VS. PLAYER (COMING SOON)".
  if (badge !== undefined) {
    const badgeText = scene.add
      .text(0, 0, `(${caps(badge)})`, { ...textStyle, fontSize: fonts.badgeSize, color: colors.comingSoon })
      .setOrigin(0, 0.5);
    const gap = sizes.bevel * 2;
    const total = labelText.width + gap + badgeText.width;
    labelText.setOrigin(0, 0.5).setX(-total / 2);
    badgeText.setX(labelText.x + labelText.width + gap).setY(labelText.height * 0.08);
    children.push(badgeText);
  } else {
    fitText(labelText, width - sizes.bevel * 4);
  }

  if (enabled) {
    const hit = scene.add.rectangle(0, 0, width, height, 0x000000, 0).setInteractive({ useHandCursor: true });
    hit.on('pointerover', () => plate.setState(selected ? 'selected' : 'hover'));
    hit.on('pointerout', () => plate.setState(restState));
    // Stop the click here so scene-wide handlers (e.g. firing at the grid underneath) don't also see it.
    hit.on('pointerup', (_p: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation();
      onClick?.();
    });
    children.push(hit);
  }

  return scene.add.container(x, y, children);
}
