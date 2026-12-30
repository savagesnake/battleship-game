export type SoundKind = 'music' | 'effects';

export interface SoundSettings {
  music: boolean;
  effects: boolean;
  /** What to bring back after everything was silenced at once; null when it wasn't. */
  restore: Readonly<Record<SoundKind, boolean>> | null;
}

export const ALL_ON: SoundSettings = { music: true, effects: true, restore: null };

export function switchOne(settings: SoundSettings, kind: SoundKind): SoundSettings {
  return { ...settings, [kind]: !settings[kind], restore: null };
}

/** Silences whatever is on, or brings back what the last silencing turned off. */
export function switchAll({ music, effects, restore }: SoundSettings): SoundSettings {
  if (music || effects) return { music: false, effects: false, restore: { music, effects } };
  return { ...ALL_ON, ...restore, restore: null };
}

// The player's current choice (SPEC §8.3). Not saved between visits (SPEC §12).
let current = ALL_ON;
const listeners: ((settings: SoundSettings) => void)[] = [];

export function soundSettings(): SoundSettings {
  return current;
}

export function setSoundSettings(next: SoundSettings): void {
  current = next;
  for (const listener of listeners) listener(next);
}

/** For the audio modules, which last as long as the page. Screens repaint themselves instead. */
export function onSoundSettings(listener: (settings: SoundSettings) => void): void {
  listeners.push(listener);
}
