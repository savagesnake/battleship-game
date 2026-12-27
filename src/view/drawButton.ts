import Phaser from 'phaser';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { uiArtKey } from '../themes/assets';
import { drawText, setText, themeCaps } from './drawText';
import { frameOutline } from './frameOutline';

export interface ButtonOptions {
  /** Centre. */
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  /** `primary` is the screen's main action; there should be one at most. */
  variant?: 'primary' | 'secondary' | undefined;
  enabled?: boolean | undefined;
  align?: 'centre' | 'left' | undefined;
  /** Tag on the right-hand side, e.g. "Coming soon". */
  badge?: string | undefined;
  onClick?: (() => void) | undefined;
}

export interface ButtonView {
  root: Phaser.GameObjects.Container;
  setEnabled: (enabled: boolean) => void;
  setLabel: (label: string) => void;
}

type StopEvent = Phaser.Types.Input.EventData;

/** Keeps a click from also reaching scene-wide handlers, e.g. firing at the grid underneath. */
export function onPress(target: Phaser.GameObjects.GameObject, action?: () => void): void {
  target.on('pointerup', (_p: Phaser.Input.Pointer, _x: number, _y: number, event: StopEvent) => {
    event.stopPropagation();
    action?.();
  });
}

/** Button (SPEC §8) that lifts on hover and dips when pressed. Disabled buttons ignore the pointer entirely. */
export function drawButton(scene: Phaser.Scene, options: ButtonOptions): ButtonView {
  const { x, y, width, height, variant = 'secondary', badge, align = 'centre', onClick } = options;
  const { colors, shape, id } = activeTheme();
  const primary = variant === 'primary';
  const small = height < tokens.sizes.buttonHeight;
  let enabled = options.enabled ?? true;

  const box = { x: -width / 2, y: -height / 2, width, height };
  const cut = { ...shape, radius: small ? shape.radius * 0.65 : shape.radius };
  const points = frameOutline(box, cut);
  const artKey = uiArtKey(id, 'plate');
  const art = scene.textures.exists(artKey)
    ? scene.add.nineslice(0, 0, artKey, undefined, width, height, 16, 16, 16, 16)
    : null;
  const glow = scene.add
    .image(0, height * 0.2, 'fx:soft')
    .setDisplaySize(width * 1.25, height * 2.4)
    .setTint(colors.accent)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(0);
  const face = scene.add.graphics();
  const label = drawText(scene, 0, 0, options.label, {
    size: small ? 'smallButtonSize' : 'buttonSize',
    strong: true,
    maxWidth: width - tokens.spacing.sectionGap * 2,
  });

  const paint = (hover: boolean) => {
    const filled = primary && enabled;
    label.setColor(!enabled ? colors.textDisabled : filled ? colors.onAccent : colors.text);
    art?.setAlpha(enabled ? 1 : 0.45);
    face.clear();
    if (!art) {
      face
        .fillStyle(filled ? colors.accent : colors.surfaceRaised, filled ? 1 : enabled ? 0.92 : 0.5)
        .fillPoints(points, true);
    }
    if (hover) face.fillStyle(0xffffff, filled ? 0.18 : 0.07).fillPoints(points, true);
    face
      .lineStyle(1.5, hover ? colors.accent : filled ? colors.fireHot : colors.edge, hover ? 1 : enabled ? 0.65 : 0.3)
      .strokePoints(points, true, true);
  };

  // Hover and press scale the inner container, so they never fight a screen's entrance animation on `root`.
  const body = scene.add.container(0, 0, [glow, ...(art ? [art] : []), face, label]);
  const root = scene.add.container(x, y, [body]);
  if (align === 'left') label.setOrigin(0, 0.5).setX(-width / 2 + tokens.spacing.panelPadding);
  if (badge !== undefined) {
    body.add(
      drawText(scene, width / 2 - tokens.spacing.panelPadding, 0, themeCaps(badge), {
        size: 'labelSize',
        color: colors.accentText,
        origin: [1, 0.5],
      }),
    );
  }

  const hit = scene.add.rectangle(0, 0, width, height, 0x000000, 0);
  body.add(hit);
  const animate = (scale: number, glowAlpha: number) => {
    const duration = tokens.timings.hoverMs;
    scene.tweens.killTweensOf([body, glow]);
    scene.tweens.add({ targets: body, scale, duration, ease: 'Sine.out' });
    scene.tweens.add({ targets: glow, alpha: glowAlpha, duration });
  };
  const rest = () => {
    paint(false);
    animate(1, 0);
  };
  hit.on('pointerover', () => {
    paint(true);
    animate(1.02, primary ? 0.5 : 0.18);
  });
  hit.on('pointerout', rest);
  hit.on('pointerdown', () => animate(0.97, primary ? 0.7 : 0.3));
  onPress(hit, () => {
    animate(1, 0);
    onClick?.();
  });

  const setEnabled = (next: boolean) => {
    const becameReady = next && !enabled;
    enabled = next;
    if (enabled) hit.setInteractive({ useHandCursor: true });
    else hit.disableInteractive();
    rest();
    // A quick flare draws the eye when the main action becomes available.
    if (becameReady && primary) scene.tweens.add({ targets: glow, alpha: { from: 0.9, to: 0 }, duration: 700 });
  };
  paint(false);
  if (enabled) hit.setInteractive({ useHandCursor: true });

  return {
    root,
    setEnabled,
    setLabel: (next) => setText(label, themeCaps(next), width - tokens.spacing.sectionGap * 2),
  };
}
