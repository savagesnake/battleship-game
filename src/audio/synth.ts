import type { SoundLayer, SoundRecipe } from './sounds';

/** Fades end just above zero: exponential ramps can't reach it. */
const SILENCE = 0.0001;
const DEFAULT_ATTACK = 0.004;
const NOISE_SECONDS = 2;

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

function noiseBuffer(context: BaseAudioContext): AudioBuffer {
  const existing = noiseBuffers.get(context);
  if (existing) return existing;
  const buffer = context.createBuffer(1, context.sampleRate * NOISE_SECONDS, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  noiseBuffers.set(context, buffer);
  return buffer;
}

function slide(param: AudioParam, from: number, to: number, start: number, end: number): void {
  param.setValueAtTime(from, start);
  param.exponentialRampToValueAtTime(to, end);
}

function playLayer(context: BaseAudioContext, output: AudioNode, layer: SoundLayer): void {
  const start = context.currentTime + (layer.at ?? 0);
  const end = start + layer.duration;
  const envelope = context.createGain();
  envelope.gain.setValueAtTime(SILENCE, start);
  envelope.gain.linearRampToValueAtTime(layer.gain, start + (layer.attack ?? DEFAULT_ATTACK));
  envelope.gain.exponentialRampToValueAtTime(SILENCE, end);
  envelope.connect(output);

  if (layer.kind === 'tone') {
    const tone = context.createOscillator();
    tone.type = layer.wave;
    slide(tone.frequency, layer.from, layer.to, start, end);
    tone.connect(envelope);
    tone.start(start);
    tone.stop(end);
    return;
  }
  const noise = context.createBufferSource();
  noise.buffer = noiseBuffer(context);
  noise.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = layer.filter;
  filter.Q.value = layer.q ?? 0.7;
  slide(filter.frequency, layer.from, layer.to, start, end);
  noise.connect(filter).connect(envelope);
  // A random starting point, so repeated shots don't sound identical.
  noise.start(start, Math.random() * NOISE_SECONDS);
  noise.stop(end);
}

/** Builds a sound from its recipe and plays it now. The browser cleans up the nodes once they finish. */
export function playRecipe(context: BaseAudioContext, output: AudioNode, recipe: SoundRecipe, volume: number): void {
  const level = context.createGain();
  level.gain.value = volume;
  level.connect(output);
  for (const layer of recipe) playLayer(context, level, layer);
}

/** Evens out overlapping blasts so they don't distort. */
export function createLimiter(context: BaseAudioContext, output: AudioNode): AudioNode {
  const limiter = context.createDynamicsCompressor();
  limiter.connect(output);
  return limiter;
}
