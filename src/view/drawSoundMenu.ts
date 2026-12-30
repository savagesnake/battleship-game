import Phaser from 'phaser';
import { soundSettings, type SoundKind } from '../audio/soundSettings';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import type { Rect } from './boardLayout';
import { onPress } from './drawButton';
import { drawPanel } from './drawPanel';
import { drawText } from './drawText';
import { viewRect } from './viewport';

export interface SoundMenuView {
  /** Destroy to close the menu. */
  root: Phaser.GameObjects.Container;
  /** Matches the switches to the current settings. */
  refresh: () => void;
}

const KINDS: readonly SoundKind[] = ['music', 'effects'];

/** Dropdown under the speaker button (SPEC §8.3) with one on/off row each for music and sound effects. */
export function drawSoundMenu(
  scene: Phaser.Scene,
  rect: Rect,
  { onSwitch, onClose }: { onSwitch: (kind: SoundKind) => void; onClose: () => void },
): SoundMenuView {
  const { sizes, spacing, timings, depths } = tokens;
  const { text } = activeTheme();
  const view = viewRect();
  // Invisible, over the whole window: a click outside the menu closes it and reaches nothing else.
  const backdrop = scene.add.rectangle(view.x, view.y, view.width, view.height, 0x000000, 0).setOrigin(0).setInteractive();
  onPress(backdrop, onClose);
  const pane = scene.add
    .rectangle(rect.x, rect.y, rect.width, rect.height, 0x000000, 0)
    .setOrigin(0)
    .setInteractive();
  onPress(pane);

  const rows = KINDS.map((kind, i) => {
    const box = {
      x: rect.x + spacing.soundMenuPadding,
      y: rect.y + spacing.soundMenuPadding + i * sizes.soundMenuRowHeight,
      width: rect.width - spacing.soundMenuPadding * 2,
      height: sizes.soundMenuRowHeight,
    };
    return drawSwitchRow(scene, box, text.soundLabels[kind], () => soundSettings()[kind], () => onSwitch(kind));
  });
  const content = scene.add.container(0, 0, [
    pane,
    drawPanel(scene, rect, { alpha: 1 }),
    ...rows.flatMap((row) => row.parts),
  ]);
  // Keeps the aiming marker and ship preview from following the pointer underneath.
  for (const target of [backdrop, pane, ...rows.map((row) => row.hit)]) {
    target.on('pointermove', (_p: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => event.stopPropagation());
  }
  scene.tweens.add({ targets: content, y: { from: -8, to: 0 }, alpha: { from: 0, to: 1 }, duration: timings.hoverMs, ease: 'Cubic.out' });

  return {
    root: scene.add.container(0, 0, [backdrop, content]).setDepth(depths.dialog),
    refresh: () => rows.forEach((row) => row.paint()),
  };
}

/** A label with a sliding switch on its right; the whole row can be pressed. */
function drawSwitchRow(scene: Phaser.Scene, box: Rect, label: string, isOn: () => boolean, onClick: () => void) {
  const { colors } = activeTheme();
  const { sizes, spacing } = tokens;
  const { switchWidth: width, switchHeight: height } = sizes;
  const middle = box.y + box.height / 2;
  const left = box.x + box.width - spacing.soundMenuPadding - width;
  const labelX = box.x + spacing.soundMenuPadding;

  const hit = scene.add.rectangle(box.x, box.y, box.width, box.height, 0xffffff, 0).setOrigin(0).setInteractive({ useHandCursor: true });
  hit.on('pointerover', () => hit.setFillStyle(0xffffff, 0.07));
  hit.on('pointerout', () => hit.setFillStyle(0xffffff, 0));
  onPress(hit, onClick);
  const words = drawText(scene, labelX, middle, label, {
    size: 'smallButtonSize',
    strong: true,
    origin: [0, 0.5],
    maxWidth: left - labelX - spacing.buttonGap,
  });
  const track = scene.add.graphics();
  const paint = () => {
    const on = isOn();
    words.setColor(on ? colors.text : colors.textMuted);
    track
      .clear()
      .fillStyle(on ? colors.accent : colors.surfaceRaised, 1)
      .fillRoundedRect(left, middle - height / 2, width, height, height / 2)
      .lineStyle(1.5, on ? colors.accent : colors.edge, 0.8)
      .strokeRoundedRect(left, middle - height / 2, width, height, height / 2)
      .fillStyle(Phaser.Display.Color.HexStringToColor(on ? colors.onAccent : colors.textMuted).color, 1)
      .fillCircle(on ? left + width - height / 2 : left + height / 2, middle, height / 2 - 4);
  };
  paint();
  return { parts: [hit, words, track], hit, paint };
}
