import Phaser from 'phaser';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import type { SoundName } from './sounds';
import { createLimiter, playRecipe } from './synth';

// Kept here because Phaser's own mute flag lags until the audio clock runs. Not saved between visits (SPEC §12).
let muted = false;

const outputs = new WeakMap<BaseAudioContext, AudioNode>();

function outputFor({ context, destination }: Phaser.Sound.WebAudioSoundManager): AudioNode {
  const output = outputs.get(context) ?? createLimiter(context, destination);
  outputs.set(context, output);
  return output;
}

/** Plays the active theme's version of a sound. Does nothing when muted or when the browser has no audio. */
export function playSound(scene: Phaser.Scene, name: SoundName): void {
  const manager = scene.sound;
  if (muted || !(manager instanceof Phaser.Sound.WebAudioSoundManager)) return;
  // Until the first click the audio clock is stopped; sounds queued now would all go off together later.
  if (manager.context.state !== 'running') return;
  playRecipe(manager.context, outputFor(manager), activeTheme().sounds[name], tokens.audio.volumes[name]);
}

export function isMuted(): boolean {
  return muted;
}

/** Also cuts off anything still sounding. */
export function toggleMute(scene: Phaser.Scene): void {
  muted = !muted;
  scene.sound.setMute(muted);
}
