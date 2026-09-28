/**
 * Rough bounding box around Israel (Metula to Eilat, the coast to the Golan).
 * Used only to pre-fill the "in Israel" toggle (Yom Tov days); the user can change it.
 */
const ISRAEL_BOX = { minLat: 29.45, maxLat: 33.34, minLon: 34.2, maxLon: 35.9 } as const;

/** True when the coordinates fall inside Israel's rough bounding box. */
export function isInIsraelApprox(latitude: number, longitude: number): boolean {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return false;
  return (
    latitude >= ISRAEL_BOX.minLat &&
    latitude <= ISRAEL_BOX.maxLat &&
    longitude >= ISRAEL_BOX.minLon &&
    longitude <= ISRAEL_BOX.maxLon
  );
}
