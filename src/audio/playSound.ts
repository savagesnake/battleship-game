import Phaser from 'phaser';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import type { SoundName } from './sounds';
import { onSoundSettings, soundSettings } from './soundSettings';
import { createLimiter, playRecipe } from './synth';

interface EffectsOutput {
  input: AudioNode;
  /** Last in line, so switching effects off also cuts off anything still sounding. */
  toggle: GainNode;
}

let output: EffectsOutput | null = null;

onSoundSettings(({ effects }) => {
  if (output) output.toggle.gain.value = effects ? 1 : 0;
});

function outputFor({ context, destination }: Phaser.Sound.WebAudioSoundManager): AudioNode {
  if (!output) {
    const toggle = context.createGain();
    toggle.connect(destination);
    output = { input: createLimiter(context, toggle), toggle };
  }
  return output.input;
}

/** Plays the active theme's version of a sound. Does nothing when effects are off or when the browser has no audio. */
export function playSound(scene: Phaser.Scene, name: SoundName): void {
  const manager = scene.sound;
  if (!soundSettings().effects || !(manager instanceof Phaser.Sound.WebAudioSoundManager)) return;
  // Until the first click the audio clock is stopped; sounds queued now would all go off together later.
  if (manager.context.state !== 'running') return;
  playRecipe(manager.context, outputFor(manager), activeTheme().sounds[name], tokens.audio.volumes[name]);
}
