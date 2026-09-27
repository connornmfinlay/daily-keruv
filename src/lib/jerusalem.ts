// Pure maths for the Jerusalem compass. No React, no sensors.

export type LatLng = { latitude: number; longitude: number };
export type BearingMode = 'greatCircle' | 'rhumb';

export const TEMPLE_MOUNT: LatLng = { latitude: 31.7781, longitude: 35.2354 };

const EARTH_RADIUS_KM = 6371;

const toRad = (deg: number) => (deg * Math.PI) / 180;
const toDeg = (rad: number) => (rad * 180) / Math.PI;

/** Normalise any angle to [0, 360). */
const normalise = (deg: number) => ((deg % 360) + 360) % 360;

/** Initial great-circle bearing from `from` to `to`, in degrees [0, 360). */
export function greatCircleBearing(from: LatLng, to: LatLng): number {
  const φ1 = toRad(from.latitude);
  const φ2 = toRad(to.latitude);
  const Δλ = toRad(to.longitude - from.longitude);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return normalise(toDeg(Math.atan2(y, x)));
}

/** Constant (rhumb-line / loxodrome) bearing from `from` to `to`, in degrees [0, 360). */
export function rhumbBearing(from: LatLng, to: LatLng): number {
  const φ1 = toRad(from.latitude);
  const φ2 = toRad(to.latitude);
  let Δλ = toRad(to.longitude - from.longitude);
  // Take the shorter way round across the antimeridian.
  if (Math.abs(Δλ) > Math.PI) Δλ = Δλ > 0 ? Δλ - 2 * Math.PI : Δλ + 2 * Math.PI;
  const Δψ = Math.log(Math.tan(Math.PI / 4 + φ2 / 2) / Math.tan(Math.PI / 4 + φ1 / 2));
  return normalise(toDeg(Math.atan2(Δλ, Δψ)));
}

/** Haversine great-circle distance in kilometres. */
export function distanceKm(from: LatLng, to: LatLng): number {
  const φ1 = toRad(from.latitude);
  const φ2 = toRad(to.latitude);
  const Δφ = φ2 - φ1;
  const Δλ = toRad(to.longitude - from.longitude);
  const a = Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Bearing from `from` to the Temple Mount, in degrees [0, 360). */
export function bearingToJerusalem(from: LatLng, mode: BearingMode): number {
  return mode === 'rhumb' ? rhumbBearing(from, TEMPLE_MOUNT) : greatCircleBearing(from, TEMPLE_MOUNT);
}

/** Signed turn from `heading` to `bearing`, in degrees (-180, 180]. Positive = turn clockwise. */
export function relativeAngle(heading: number, bearing: number): number {
  const d = normalise(bearing - heading);
  return d > 180 ? d - 360 : d;
}

/** True when `heading` is within `tolerance` degrees of `bearing`. */
export function isFacing(heading: number, bearing: number, tolerance = 5): boolean {
  return Math.abs(relativeAngle(heading, bearing)) <= tolerance;
}
