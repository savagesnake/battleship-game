import Phaser from 'phaser';
import { tokens } from '../theme';
import { SONG } from '../themes/assets';
import { onSoundSettings, soundSettings } from './soundSettings';

interface Playing {
  /** Fades and dips. */
  level: GainNode;
  /** The player's music on/off choice, kept apart so it can't get mixed up with a dip. */
  toggle: GainNode;
}

// The song outlives every scene, so its state lives here.
let requested = false;
let playing: Playing | null = null;

/** Glides from wherever the level is now; safe to call while an earlier glide is still under way. */
function glide(param: AudioParam, to: number, start: number, ms: number): void {
  // A third of the time as the constant covers 95% of the distance in `ms`.
  param.setTargetAtTime(to, start, ms / 3000);
}

async function fetchSong(context: AudioContext): Promise<AudioBuffer> {
  const response = await fetch(SONG.path);
  if (!response.ok) throw new Error(`${SONG.path}: ${response.status}`);
  return context.decodeAudioData(await response.arrayBuffer());
}

/**
 * Loads the song and loops it from then on, across every screen (SPEC §8.3). Does nothing once it has
 * started. Until the player's first click the browser keeps the audio clock stopped, so the song waits.
 */
export function startMusic(scene: Phaser.Scene): void {
  const manager = scene.sound;
  if (requested || !(manager instanceof Phaser.Sound.WebAudioSoundManager)) return;
  requested = true;
  const { context, destination } = manager;
  fetchSong(context)
    .then((buffer) => {
      const { volume, fadeInMs } = tokens.audio.music;
      const level = context.createGain();
      level.gain.setValueAtTime(0, context.currentTime);
      glide(level.gain, volume, context.currentTime, fadeInMs);
      const toggle = context.createGain();
      toggle.gain.value = soundSettings().music ? 1 : 0;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(level).connect(toggle).connect(destination);
      source.start();
      playing = { level, toggle };
    })
    .catch((error: unknown) => {
      // Forget the failed attempt, so the next visit to the menu tries again.
      requested = false;
      console.warn('Music not available', error);
    });
}

/** Turns the music down for a moment so the win or lose tune is heard, then brings it back. With effects off there's no tune. */
export function dipMusic(): void {
  if (!playing || !soundSettings().effects) return;
  const { level } = playing;
  const { gain } = level;
  const { volume, dip } = tokens.audio.music;
  const now = level.context.currentTime;
  glide(gain, dip.volume, now, dip.fadeMs);
  glide(gain, volume, now + dip.holdMs / 1000, dip.returnMs);
}

/** Silences or restores the song, which keeps its place meanwhile. */
onSoundSettings(({ music }) => {
  if (!playing) return;
  const { toggle } = playing;
  glide(toggle.gain, music ? 1 : 0, toggle.context.currentTime, tokens.audio.music.toggleMs);
});
