import Phaser from 'phaser';

/** Shrinks a text object uniformly if it's wider than `maxWidth` (long themed messages stay on screen). */
export function fitText(text: Phaser.GameObjects.Text, maxWidth: number): Phaser.GameObjects.Text {
  if (text.width > maxWidth) text.setScale(maxWidth / text.width);
  return text;
}
