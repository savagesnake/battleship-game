import Phaser from 'phaser';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { layout } from './boardLayout';
import { drawButton } from './drawButton';
import { drawPanel } from './drawPanel';
import { fitText } from './fitText';

export interface ConfirmDialogOptions {
  title: string;
  body: string;
  cancelLabel: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Modal confirm dialog. A full-canvas overlay swallows clicks, so nothing underneath (e.g. the
 * Target grid) can be clicked while it's open. Destroy the returned container to close it.
 */
export function drawConfirmDialog(scene: Phaser.Scene, options: ConfirmDialogOptions): Phaser.GameObjects.Container {
  const { colors, fonts } = activeTheme();
  const { sizes, spacing } = tokens;
  const centreX = layout.width / 2;
  const centreY = layout.height / 2;
  const top = centreY - sizes.dialogHeight / 2;

  const overlay = scene.add
    .rectangle(0, 0, layout.width, layout.height, colors.background, sizes.overlayAlpha)
    .setOrigin(0)
    .setInteractive();
  // Stop the click reaching the scene-level handler that fires at the grid.
  overlay.on('pointerup', (_p: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) =>
    event.stopPropagation(),
  );

  const panel = drawPanel(scene, { x: centreX - sizes.dialogWidth / 2, y: top, width: sizes.dialogWidth, height: sizes.dialogHeight }, { fillAlpha: 1 });
  // Invisible hit area over the box so clicks inside it don't reach the overlay or the grid.
  const panelHit = scene.add.rectangle(centreX, centreY, sizes.dialogWidth, sizes.dialogHeight, 0x000000, 0).setInteractive();
  panelHit.on('pointerup', (_p: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) =>
    event.stopPropagation(),
  );

  const maxTextWidth = sizes.dialogWidth - spacing.margin * 2;
  const title = fitText(
    scene.add
      .text(centreX, top + spacing.margin + spacing.statusLineHeight / 2, fonts.uppercase ? options.title.toUpperCase() : options.title, {
        fontFamily: fonts.family,
        fontStyle: fonts.strongWeight,
        fontSize: fonts.buttonSize,
        color: colors.text,
      })
      .setOrigin(0.5)
      .setShadow(0, 2, colors.textShadow, 2),
    maxTextWidth,
  );
  const body = fitText(
    scene.add
      .text(centreX, top + spacing.margin + spacing.statusLineHeight * 1.5, options.body, {
        fontFamily: fonts.family,
        fontSize: fonts.labelSize,
        color: colors.textMuted,
      })
      .setOrigin(0.5),
    maxTextWidth,
  );

  const buttonY = top + sizes.dialogHeight - spacing.margin - sizes.tinyButtonHeight;
  // Two buttons side by side inside the frame's padding.
  const buttonWidth = (sizes.dialogWidth - sizes.dialogPadding * 2 - spacing.buttonGap) / 2;
  const offset = (buttonWidth + spacing.buttonGap) / 2;
  const cancel = drawButton(scene, {
    x: centreX - offset,
    y: buttonY,
    size: 'small',
    width: buttonWidth,
    label: options.cancelLabel,
    enabled: true,
    onClick: options.onCancel,
  });
  const confirm = drawButton(scene, {
    x: centreX + offset,
    y: buttonY,
    size: 'small',
    width: buttonWidth,
    label: options.confirmLabel,
    enabled: true,
    onClick: options.onConfirm,
  });

  return scene.add.container(0, 0, [overlay, ...panel, panelHit, title, body, cancel, confirm]).setDepth(1000);
}
