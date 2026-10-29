import { useCallback, useState } from 'react';

/** Sections mounted when a service opens: enough for the first screens, quick to show. */
export const INITIAL_SECTIONS = 4;
/** Sections added each time the reader nears the end of what is mounted. */
export const SECTION_BATCH = 4;
/** Mount more once the reader is within this many screens of the end. */
export const NEAR_END_SCREENS = 2;

export type ScrollMetrics = { offset: number; viewport: number; content: number };

/** True when what is left below the viewport is less than `screens` screens. */
export function nearEnd({ offset, viewport, content }: ScrollMetrics, screens = NEAR_END_SCREENS): boolean {
  if (viewport <= 0) return false;
  return content - (offset + viewport) < screens * viewport;
}

/**
 * How many of `total` sections to mount. It only ever grows: sections above the viewport are never
 * unmounted, so nothing above the reader changes height by itself (task 101).
 */
export function useProgressiveSections(total: number, initial = INITIAL_SECTIONS, batch = SECTION_BATCH) {
  const [count, setCount] = useState(initial);
  const more = useCallback(
    () => setCount((c) => (c >= total ? c : Math.min(total, c + batch))),
    [total, batch],
  );
  /** Mount up to the section at `index`, plus a batch after it to read on into. */
  const ensure = useCallback(
    (index: number) => setCount((c) => Math.max(c, Math.min(total, index + 1 + batch))),
    [total, batch],
  );
  const mounted = Math.min(count, total);
  return { mounted, done: mounted >= total, more, ensure };
}

/** Layout y and the content offset can differ by a rounding error. */
const PIN_TOLERANCE = 1;

/**
 * Which section's title to pin over the text at scroll offset `y`, given the sections' tops in
 * order (undefined until laid out) and the pinned bar's height: the last section starting at or
 * above `y`. None before the first section, and none while the next section's heading is closer
 * to the top than the bar is tall, so the old title never covers the incoming heading.
 */
export function pinnedSection(tops: readonly (number | undefined)[], y: number, barHeight: number): number | null {
  let pinned: number | null = null;
  for (let i = 0; i < tops.length; i++) {
    const at = tops[i];
    if (at === undefined || at > y + PIN_TOLERANCE) {
      if (pinned !== null && at !== undefined && at < y + barHeight) return null;
      break;
    }
    pinned = i;
  }
  return pinned;
}
