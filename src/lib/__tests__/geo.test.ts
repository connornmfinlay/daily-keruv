import { isInIsraelApprox } from '../geo';

describe('isInIsraelApprox', () => {
  it.each([
    ['Jerusalem', 31.778, 35.235],
    ['Tel Aviv', 32.0853, 34.7818],
    ['Haifa', 32.794, 34.9896],
    ['Eilat', 29.5577, 34.9519],
    ['Beersheba', 31.252, 34.7915],
    ['Metula', 33.2786, 35.5783],
    ['Katzrin', 32.9926, 35.6887],
  ])('is true for %s', (_name, lat, lon) => {
    expect(isInIsraelApprox(lat, lon)).toBe(true);
  });

  it.each([
    ['New York', 40.7128, -74.006],
    ['London', 51.5074, -0.1278],
    ['Amman', 31.9539, 35.9106],
    ['Beirut', 33.8938, 35.5018],
    ['Damascus', 33.5138, 36.2765],
    ['Cairo', 30.0444, 31.2357],
    ['Sydney', -33.8688, 151.2093],
  ])('is false for %s', (_name, lat, lon) => {
    expect(isInIsraelApprox(lat, lon)).toBe(false);
  });

  it('is false for non-finite input', () => {
    expect(isInIsraelApprox(Number.NaN, 35)).toBe(false);
    expect(isInIsraelApprox(31.7, Number.POSITIVE_INFINITY)).toBe(false);
  });
});
