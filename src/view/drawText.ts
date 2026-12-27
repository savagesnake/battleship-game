import Phaser from 'phaser';
import { activeTheme } from '../themes/activeTheme';
import type { ThemeFonts } from '../themes/types';
import { viewZoom } from './viewport';

type SizeKey = { [K in keyof ThemeFonts]: K extends `${string}Size` ? K : never }[keyof ThemeFonts];

export interface TextOptions {
  size: SizeKey;
  color?: string | undefined;
  /** Headings and buttons: heavier, spaced, and in capitals when the theme asks for it. */
  strong?: boolean | undefined;
  origin?: readonly [number, number] | undefined;
  maxWidth?: number | undefined;
  shadow?: boolean | undefined;
}

export function themeCaps(value: string): string {
  return activeTheme().fonts.uppercase ? value.toUpperCase() : value;
}

/** Text in the theme's font, rasterised at screen resolution and shrunk if it's wider than `maxWidth`. */
export function drawText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  value: string,
  options: TextOptions,
): Phaser.GameObjects.Text {
  const { fonts, colors } = activeTheme();
  const { size, strong = false, origin = [0.5, 0.5], maxWidth, shadow = false } = options;
  const text = scene.add
    .text(x, y, strong ? themeCaps(value) : value, {
      fontFamily: fonts.family,
      fontSize: fonts[size],
      color: options.color ?? colors.text,
      ...(strong ? { fontStyle: fonts.strongWeight } : {}),
    })
    .setResolution(viewZoom())
    .setOrigin(...origin);
  if (strong && fonts.letterSpacing) text.setLetterSpacing(fonts.letterSpacing);
  if (shadow) text.setShadow(0, 2, colors.textShadow, 6, false, true);
  if (maxWidth !== undefined) fitText(text, maxWidth);
  return text;
}

/** Changes the words of an existing text object, refitting it to the same width. */
export function setText(text: Phaser.GameObjects.Text, value: string, maxWidth: number): void {
  text.setScale(1).setText(value);
  fitText(text, maxWidth);
}

function fitText(text: Phaser.GameObjects.Text, maxWidth: number): void {
  if (text.width > maxWidth) text.setScale(maxWidth / text.width);
}
