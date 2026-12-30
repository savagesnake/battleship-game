import Phaser from 'phaser';
import { playSound } from '../audio/playSound';
import { setSoundSettings, soundSettings, switchAll, switchOne, type SoundSettings } from '../audio/soundSettings';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import type { SoundButtonLayout } from './boardLayout';
import { drawButton } from './drawButton';
import { drawSoundMenu, type SoundMenuView } from './drawSoundMenu';

/**
 * Speaker button (SPEC §8.3) that opens a menu with separate switches for music and sound effects.
 * N switches the music and M silences everything, whether or not the menu is open.
 */
export function drawSoundButton(scene: Phaser.Scene, at: SoundButtonLayout): void {
  const { sizes, depths } = tokens;
  const icon = scene.add.graphics();
  let menu: SoundMenuView | null = null;

  const change = (next: SoundSettings) => {
    setSoundSettings(next);
    paintSpeaker(icon);
    menu?.refresh();
    // Confirms the press, unless effects are now off.
    playSound(scene, 'click');
  };
  const close = () => {
    menu?.root.destroy();
    menu = null;
  };
  const open = () => {
    menu = drawSoundMenu(scene, at.menu, { onSwitch: (kind) => change(switchOne(soundSettings(), kind)), onClose: close });
  };

  const { root } = drawButton(scene, {
    ...at.button,
    width: sizes.soundButtonWidth,
    height: sizes.smallButtonHeight,
    label: '',
    // While the menu is open its backdrop covers this button, so a second press closes the menu.
    onClick: open,
  });
  root.add(icon).setDepth(depths.hud);
  paintSpeaker(icon);

  const { keyboard } = scene.input;
  keyboard?.on('keydown-N', (event: KeyboardEvent) => {
    if (!event.repeat) change(switchOne(soundSettings(), 'music'));
  });
  keyboard?.on('keydown-M', (event: KeyboardEvent) => {
    if (!event.repeat) change(switchAll(soundSettings()));
  });
  keyboard?.on('keydown-ESC', close);
}

/** A speaker with two sound waves when all is on, one when only music or effects are, and a cross when silent. */
function paintSpeaker(icon: Phaser.GameObjects.Graphics): void {
  const { colors } = activeTheme();
  const { music, effects } = soundSettings();
  const waves = Number(music) + Number(effects);
  const color = Phaser.Display.Color.HexStringToColor(waves ? colors.text : colors.textMuted).color;
  // Everything is a fraction of the button, so the icon scales with it.
  const unit = tokens.sizes.smallButtonHeight / 36;
  const vec = (x: number, y: number) => new Phaser.Math.Vector2(x * unit, y * unit);
  icon
    .clear()
    .fillStyle(color, 1)
    .fillPoints([vec(-10, -3), vec(-6, -3), vec(-1, -8), vec(-1, 8), vec(-6, 3), vec(-10, 3)], true)
    .lineStyle(2 * unit, color, 1);
  if (!waves) {
    icon.lineBetween(4 * unit, -4 * unit, 11 * unit, 4 * unit).lineBetween(4 * unit, 4 * unit, 11 * unit, -4 * unit);
    return;
  }
  for (const radius of [5, 10].slice(0, waves)) icon.beginPath().arc(1 * unit, 0, radius * unit, -0.85, 0.85).strokePath();
}
