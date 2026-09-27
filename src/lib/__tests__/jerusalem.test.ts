import {
  TEMPLE_MOUNT,
  bearingToJerusalem,
  distanceKm,
  greatCircleBearing,
  isFacing,
  relativeAngle,
  rhumbBearing,
} from '../jerusalem';

const LONDON = { latitude: 51.5074, longitude: -0.1278 };
const NEW_YORK = { latitude: 40.7128, longitude: -74.006 };
const TEL_AVIV = { latitude: 32.0853, longitude: 34.7818 };

// Within ±1°.
const expectDeg = (actual: number, expected: number) =>
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(1);

describe('TEMPLE_MOUNT', () => {
  it('has the expected coordinates', () => {
    expect(TEMPLE_MOUNT).toEqual({ latitude: 31.7781, longitude: 35.2354 });
  });
});

describe('greatCircleBearing', () => {
  it('London → Jerusalem is ~113°', () => {
    expectDeg(greatCircleBearing(LONDON, TEMPLE_MOUNT), 113);
  });

  it('New York → Jerusalem is ~54°', () => {
    expectDeg(greatCircleBearing(NEW_YORK, TEMPLE_MOUNT), 54);
  });

  // ~34 km south and ~43 km east of Tel Aviv centre → ~128° (between ESE and SE).
  it('Tel Aviv → Jerusalem is ~128° (south-east quadrant)', () => {
    expectDeg(greatCircleBearing(TEL_AVIV, TEMPLE_MOUNT), 128.5);
  });

  it('returns values in [0, 360)', () => {
    const west = greatCircleBearing(TEMPLE_MOUNT, NEW_YORK);
    expect(west).toBeGreaterThanOrEqual(0);
    expect(west).toBeLessThan(360);
    expect(west).toBeGreaterThan(180);
  });
});

describe('rhumbBearing', () => {
  it('New York → Jerusalem is ~95°', () => {
    expectDeg(rhumbBearing(NEW_YORK, TEMPLE_MOUNT), 95);
  });

  it('returns values in [0, 360)', () => {
    const west = rhumbBearing(TEMPLE_MOUNT, NEW_YORK);
    expect(west).toBeGreaterThanOrEqual(0);
    expect(west).toBeLessThan(360);
    expectDeg(west, 275);
  });
});

describe('distanceKm', () => {
  it('is ~0 from the Temple Mount itself', () => {
    expect(distanceKm(TEMPLE_MOUNT, TEMPLE_MOUNT)).toBeCloseTo(0, 6);
  });

  it('London → Jerusalem is ~3,600 km', () => {
    const d = distanceKm(LONDON, TEMPLE_MOUNT);
    expect(d).toBeGreaterThan(3550);
    expect(d).toBeLessThan(3650);
  });
});

describe('bearingToJerusalem', () => {
  it('uses great-circle or rhumb by mode', () => {
    expectDeg(bearingToJerusalem(NEW_YORK, 'greatCircle'), 54);
    expectDeg(bearingToJerusalem(NEW_YORK, 'rhumb'), 95);
  });
});

describe('relativeAngle', () => {
  it('wraps around north (heading 350, bearing 10 → 20)', () => {
    expect(relativeAngle(350, 10)).toBeCloseTo(20);
  });

  it('wraps the other way (heading 10, bearing 350 → -20)', () => {
    expect(relativeAngle(10, 350)).toBeCloseTo(-20);
  });

  it('stays within [-180, 180]', () => {
    for (let h = 0; h < 360; h += 15) {
      for (let b = 0; b < 360; b += 15) {
        const r = relativeAngle(h, b);
        expect(r).toBeGreaterThanOrEqual(-180);
        expect(r).toBeLessThanOrEqual(180);
      }
    }
  });
});

describe('isFacing', () => {
  it('is true within the default 5° tolerance', () => {
    expect(isFacing(110, 113)).toBe(true);
    expect(isFacing(358, 2)).toBe(true);
  });

  it('is false outside the tolerance', () => {
    expect(isFacing(100, 113)).toBe(false);
  });

  it('respects a custom tolerance', () => {
    expect(isFacing(100, 113, 15)).toBe(true);
  });
});
