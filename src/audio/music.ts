import Phaser from 'phaser';
import { tokens } from '../theme';
import { BATTLE_SONG } from '../themes/assets';

interface Playing {
  /** Set once the song has loaded and is sounding. */
  output: { source: AudioBufferSourceNode; level: GainNode } | null;
}

let playing: Playing | null = null;

let song: Promise<AudioBuffer> | null = null;

/** Downloads and decodes the song once. A failed load is forgotten, so the next request tries again. */
function loadSong(context: AudioContext): Promise<AudioBuffer> {
  song ??= fetchSong(context).catch((error: unknown) => {
    song = null;
    throw error;
  });
  return song;
}

async function fetchSong(context: AudioContext): Promise<AudioBuffer> {
  const response = await fetch(BATTLE_SONG.path);
  if (!response.ok) throw new Error(`${BATTLE_SONG.path}: ${response.status}`);
  return context.decodeAudioData(await response.arrayBuffer());
}

function warnMissing(error: unknown): void {
  console.warn('Battle music not available', error);
}

/** Starts loading the song ahead of the battle, so it's usually ready when the battle starts. */
export function preloadMusic(scene: Phaser.Scene): void {
  const manager = scene.sound;
  if (manager instanceof Phaser.Sound.WebAudioSoundManager) loadSong(manager.context).catch(warnMissing);
}

/**
 * Fades in the battle music (SPEC §8.3). Does nothing if it's already playing, so rebuilding the screen
 * for a new window size doesn't restart it. Mute is handled by Phaser's sound manager further down the
 * line: muted music keeps its place.
 */
export function startMusic(scene: Phaser.Scene): void {
  const manager = scene.sound;
  if (playing || !(manager instanceof Phaser.Sound.WebAudioSoundManager)) return;
  const { context, destination } = manager;
  const current: Playing = { output: null };
  playing = current;
  loadSong(context)
    .then((buffer) => {
      // The game may have ended while the song was loading.
      if (playing !== current) return;
      const { volume, fadeInMs } = tokens.audio.music;
      const level = context.createGain();
      level.gain.setValueAtTime(0, context.currentTime);
      level.gain.linearRampToValueAtTime(volume, context.currentTime + fadeInMs / 1000);
      level.connect(destination);
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(level);
      source.start();
      current.output = { source, level };
    })
    .catch(warnMissing);
}

/** Fades the music out. Safe to call when nothing is playing. */
export function stopMusic(scene: Phaser.Scene): void {
  const output = playing?.output;
  playing = null;
  const manager = scene.sound;
  if (!output || !(manager instanceof Phaser.Sound.WebAudioSoundManager)) return;
  const { source, level } = output;
  const now = manager.context.currentTime;
  const end = now + tokens.audio.music.fadeOutMs / 1000;
  const from = level.gain.value;
  level.gain.cancelScheduledValues(now);
  level.gain.setValueAtTime(from, now);
  level.gain.linearRampToValueAtTime(0, end);
  source.stop(end);
}
