import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';

import { nextFacing } from '../lib/facing';

/**
 * Whether the device is facing Jerusalem, with hysteresis (see `nextFacing`).
 * Plays one light haptic each time the zone is entered; not again until it is left and re-entered.
 */
export function useFacingState(heading: number | null, bearing: number | null): boolean {
  const [facing, setFacing] = useState(false);
  const next = bearing === null ? false : nextFacing(facing, heading, bearing);
  // Adjust state during render (React's "store info from previous renders" pattern).
  if (next !== facing) setFacing(next);

  useEffect(() => {
    if (facing) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }, [facing]);

  return facing;
}
