import Phaser from 'phaser';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { LOGO_KEY } from '../themes/assets';
import { fitWithin } from './boardLayout';
import { drawButton, type ButtonView } from './drawButton';
import { drawSoundButton } from './drawSoundButton';
import { drawText, setText, themeCaps } from './drawText';
import { layouts } from './viewport';

export type HudTone = 'normal' | 'active' | 'danger';

export interface HudView {
  button: ButtonView;
  /** Main line (e.g. whose turn it is). Swaps with a short slide when it changes. */
  setHeadline: (value: string, tone?: HudTone) => void;
  /** Supporting line (e.g. the last shot). */
  setDetail: (value: string, tone?: HudTone) => void;
}

/** Top bar for Placement and Battle: logo, status lines, the speaker button and one more. */
export function createHud(scene: Phaser.Scene, button: { label: string; onClick: () => void }): HudView {
  const { hud } = layouts().layout;
  const { colors } = activeTheme();
  const { sizes, depths, timings } = tokens;

  if (hud.logo && scene.textures.exists(LOGO_KEY)) {
    const logo = scene.add.image(hud.logo.x, hud.logo.y + hud.logo.height / 2, LOGO_KEY).setOrigin(0, 0.5);
    const size = fitWithin(logo.width, logo.height, hud.logo.width, hud.logo.height);
    logo.setDisplaySize(size.width, size.height);
  }

  const [headlineAt, detailAt] = hud.lines;
  const origin = [hud.text.align, 0.5] as const;
  const headline = drawText(scene, hud.text.x, headlineAt.y, '', { size: 'headlineSize', strong: true, origin, shadow: true });
  const detail = drawText(scene, hud.text.x, detailAt.y, '', { size: 'bodySize', origin, color: colors.textMuted, shadow: true });

  const toneColor = (tone: HudTone, normal: string) =>
    ({ normal, active: colors.accentText, danger: colors.textDanger })[tone];
  const swap = (text: Phaser.GameObjects.Text, value: string, width: number, color: string) => {
    const changed = text.text !== value;
    setText(text, value, width);
    text.setColor(color);
    if (!changed) return;
    scene.tweens.killTweensOf(text);
    scene.tweens.add({ targets: text, alpha: { from: 0, to: 1 }, x: { from: hud.text.x - 14, to: hud.text.x }, duration: timings.fadeMs, ease: 'Cubic.out' });
  };

  const view = drawButton(scene, { ...hud.button, ...button, width: sizes.smallButtonWidth, height: sizes.smallButtonHeight });
  view.root.setDepth(depths.hud);
  drawSoundButton(scene, hud.sound);
  return {
    button: view,
    setHeadline: (value, tone = 'normal') => swap(headline, themeCaps(value), headlineAt.width, toneColor(tone, colors.text)),
    setDetail: (value, tone = 'normal') => swap(detail, value, detailAt.width, toneColor(tone, colors.textMuted)),
  };
}
