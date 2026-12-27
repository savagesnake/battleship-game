import Phaser from 'phaser';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { drawButton, onPress } from './drawButton';
import { drawPanel } from './drawPanel';
import { drawText } from './drawText';
import { layouts, viewRect } from './viewport';

export interface ConfirmDialogOptions {
  title: string;
  body: string;
  cancelLabel: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Modal confirm dialog. A full-window shade swallows clicks, so nothing underneath (e.g. the Target
 * grid) can be clicked while it's open. The safe choice is the highlighted one. Destroy the returned
 * container to close it.
 */
export function drawConfirmDialog(scene: Phaser.Scene, options: ConfirmDialogOptions): Phaser.GameObjects.Container {
  const { colors } = activeTheme();
  const { sizes, spacing, alphas, timings, depths } = tokens;
  const { layout } = layouts();
  const view = viewRect();
  const width = Math.min(sizes.dialogWidth, layout.hud.width);
  const height = sizes.dialogHeight;
  const box = { x: -width / 2, y: -height / 2, width, height };
  const pad = spacing.panelPadding;

  const shade = scene.add
    .rectangle(view.x, view.y, view.width, view.height, colors.background, alphas.overlayAlpha)
    .setOrigin(0)
    .setInteractive();
  onPress(shade);

  const textWidth = width - pad * 2;
  const buttonWidth = (textWidth - spacing.buttonGap) / 2;
  const buttonY = box.y + height - pad - sizes.mediumButtonHeight / 2;
  const offset = (buttonWidth + spacing.buttonGap) / 2;
  const button = { y: buttonY, width: buttonWidth, height: sizes.mediumButtonHeight };
  const content = scene.add.container(layout.width / 2, layout.height / 2, [
    drawPanel(scene, box, { alpha: 0.96 }),
    drawText(scene, 0, box.y + pad + 16, options.title, { size: 'headlineSize', strong: true, maxWidth: textWidth }),
    drawText(scene, 0, box.y + pad + 60, options.body, { size: 'bodySize', color: colors.textMuted, maxWidth: textWidth }),
    drawButton(scene, { ...button, x: -offset, variant: 'primary', label: options.cancelLabel, onClick: options.onCancel }).root,
    drawButton(scene, { ...button, x: offset, label: options.confirmLabel, onClick: options.onConfirm }).root,
  ]);

  scene.tweens.add({ targets: shade, alpha: { from: 0, to: 1 }, duration: timings.hoverMs });
  scene.tweens.add({ targets: content, scale: { from: 0.94, to: 1 }, alpha: { from: 0, to: 1 }, duration: timings.fadeMs, ease: 'Cubic.out' });
  return scene.add.container(0, 0, [shade, content]).setDepth(depths.dialog);
}
