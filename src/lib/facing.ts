// Pure "am I facing Jerusalem?" logic for the compass. No React, no sensors.

import { relativeAngle } from './jerusalem';

/** Enter the facing zone within this many degrees of the bearing. */
export const FACING_ENTER_DEG = 5;
/** Leave the facing zone only beyond this many degrees (hysteresis, so jitter does not flap). */
export const FACING_EXIT_DEG = 8;

/**
 * Next facing state given the previous one. Uses a tighter tolerance to enter than to leave,
 * so a jittery heading near the edge does not repeatedly toggle the glow and haptic.
 * A missing heading (`null`) always leaves the zone.
 */
export function nextFacing(
  wasFacing: boolean,
  heading: number | null,
  bearing: number,
  enterDeg = FACING_ENTER_DEG,
  exitDeg = FACING_EXIT_DEG,
): boolean {
  if (heading === null) return false;
  const off = Math.abs(relativeAngle(heading, bearing));
  return off <= (wasFacing ? exitDeg : enterDeg);
}

export type HeadingSource = 'true' | 'magnetic';
export type ResolvedHeading = { heading: number; source: HeadingSource };

const usable = (deg: number) => Number.isFinite(deg) && deg >= 0;

/** Prefer the true heading; fall back to magnetic (-1 means unavailable). */
export function resolveHeading(h: { trueHeading: number; magHeading: number }): ResolvedHeading | null {
  if (usable(h.trueHeading)) return { heading: h.trueHeading, source: 'true' };
  if (usable(h.magHeading)) return { heading: h.magHeading, source: 'magnetic' };
  return null;
}

/** expo-location reports accuracy 0 (none) to 3 (high) on both platforms; 0 or 1 means calibrate. */
export function needsCalibration(accuracy: number): boolean {
  return accuracy <= 1;
}
