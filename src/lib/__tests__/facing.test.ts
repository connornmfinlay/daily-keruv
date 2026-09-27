import {
  FACING_ENTER_DEG,
  FACING_EXIT_DEG,
  needsCalibration,
  nextFacing,
  resolveHeading,
} from '../facing';

describe('nextFacing (hysteresis)', () => {
  const bearing = 100;

  it('enters when within the enter tolerance', () => {
    expect(nextFacing(false, 100, bearing)).toBe(true);
    expect(nextFacing(false, 100 + FACING_ENTER_DEG, bearing)).toBe(true);
    expect(nextFacing(false, 100 - FACING_ENTER_DEG, bearing)).toBe(true);
  });

  it('does not enter between the enter and exit tolerances', () => {
    expect(nextFacing(false, 100 + FACING_ENTER_DEG + 1, bearing)).toBe(false);
    expect(nextFacing(false, 100 - FACING_EXIT_DEG, bearing)).toBe(false);
  });

  it('stays facing until beyond the exit tolerance', () => {
    expect(nextFacing(true, 100 + FACING_ENTER_DEG + 1, bearing)).toBe(true);
    expect(nextFacing(true, 100 - FACING_EXIT_DEG, bearing)).toBe(true);
    expect(nextFacing(true, 100 + FACING_EXIT_DEG + 0.5, bearing)).toBe(false);
  });

  it('wraps around north', () => {
    expect(nextFacing(false, 358, 2)).toBe(true);
    expect(nextFacing(true, 355, 2)).toBe(true);
    expect(nextFacing(true, 350, 2)).toBe(false);
  });

  it('leaves the zone when there is no heading', () => {
    expect(nextFacing(true, null, bearing)).toBe(false);
    expect(nextFacing(false, null, bearing)).toBe(false);
  });

  it('only re-enters after leaving (a jittery heading does not flap)', () => {
    const headings = [90, 94, 104, 106, 107, 104, 109, 107, 105];
    const states: boolean[] = [];
    let facing = false;
    for (const h of headings) {
      facing = nextFacing(facing, h, bearing);
      states.push(facing);
    }
    expect(states).toEqual([false, false, true, true, true, true, false, false, true]);
    const entries = states.filter((s, i) => s && !(states[i - 1] ?? false)).length;
    expect(entries).toBe(2);
  });
});

describe('resolveHeading', () => {
  it('prefers the true heading', () => {
    expect(resolveHeading({ trueHeading: 45, magHeading: 50 })).toEqual({ heading: 45, source: 'true' });
  });

  it('falls back to the magnetic heading when true heading is unavailable', () => {
    expect(resolveHeading({ trueHeading: -1, magHeading: 50 })).toEqual({
      heading: 50,
      source: 'magnetic',
    });
  });

  it('returns null when neither is usable', () => {
    expect(resolveHeading({ trueHeading: -1, magHeading: -1 })).toBeNull();
    expect(resolveHeading({ trueHeading: NaN, magHeading: NaN })).toBeNull();
  });
});

describe('needsCalibration', () => {
  it('flags low or no accuracy', () => {
    expect(needsCalibration(0)).toBe(true);
    expect(needsCalibration(1)).toBe(true);
  });

  it('is fine at medium or high accuracy', () => {
    expect(needsCalibration(2)).toBe(false);
    expect(needsCalibration(3)).toBe(false);
  });
});
