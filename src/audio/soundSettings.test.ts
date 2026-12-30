import { describe, expect, it } from 'vitest';
import { ALL_ON, switchAll, switchOne } from './soundSettings';

const musicOff = switchOne(ALL_ON, 'music');
const effectsOff = switchOne(ALL_ON, 'effects');

describe('switchOne', () => {
  it('changes only the chosen kind', () => {
    expect(musicOff).toMatchObject({ music: false, effects: true });
    expect(effectsOff).toMatchObject({ music: true, effects: false });
    expect(switchOne(musicOff, 'music')).toEqual(ALL_ON);
  });
});

describe('switchAll', () => {
  it.each([
    ['both on', ALL_ON],
    ['music off', musicOff],
    ['effects off', effectsOff],
  ])('silences everything, then brings back what was on (%s)', (_name, before) => {
    const silent = switchAll(before);
    expect(silent).toMatchObject({ music: false, effects: false });
    expect(switchAll(silent)).toEqual(before);
  });

  it('turns both on when the player had switched each off by hand', () => {
    expect(switchAll(switchOne(musicOff, 'effects'))).toEqual(ALL_ON);
  });

  it('forgets the old mix once a switch is changed while silent', () => {
    const musicOnly = switchOne(switchAll(musicOff), 'music');
    expect(musicOnly).toMatchObject({ music: true, effects: false });
    expect(switchAll(switchAll(musicOnly))).toEqual(musicOnly);
  });
});
