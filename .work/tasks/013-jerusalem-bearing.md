# Bearing to Jerusalem (pure lib)
Status: todo

## Goal
Pure maths for the Jerusalem compass (docs/PRODUCT.md → Compass).

## Acceptance criteria
- `src/lib/qibla.ts` (name it `src/lib/jerusalem.ts`; no React):
  - `TEMPLE_MOUNT = { latitude: 31.7781, longitude: 35.2354 }`.
  - `greatCircleBearing(from, to) → degrees 0..360` (initial bearing), `rhumbBearing(from, to) → degrees 0..360`, `distanceKm(from, to)` (haversine).
  - `bearingToJerusalem(from, mode: 'greatCircle'|'rhumb')`.
  - `relativeAngle(heading, bearing) → -180..180` and `isFacing(heading, bearing, tolerance = 5)`.
- Unit tests with known values (±1°): London → ~113° great-circle; New York great-circle ~54° vs rhumb ~95°; Tel Aviv → roughly east-south-east (~100–120°); from the Temple Mount itself distance ≈ 0; wrap-around of relativeAngle (heading 350, bearing 10 → 20).
- `scripts/check.sh` passes.

## Files likely touched
- src/lib/jerusalem.ts, src/lib/__tests__/jerusalem.test.ts

## Out of scope
- Sensors, UI (task 014).
