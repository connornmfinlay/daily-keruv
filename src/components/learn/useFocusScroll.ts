import { useCallback, useEffect, useRef } from 'react';
import { AccessibilityInfo, type LayoutChangeEvent, type ScrollViewInstance } from 'react-native';

/** Space left above the target so it sits near the top, not flush against it. */
const MARGIN = 16;

/**
 * Scrolls a reader's ScrollView to a focused segment (e.g. a note opened from "My notes").
 * `onBodyLayout` goes on the View that holds the ReadingText (a direct child of the scroll
 * content); `onFocusLayout` is ReadingText's report of the segment's y inside that View.
 * It scrolls again whenever the layout changes (text loading late) until the user drags.
 */
export function useFocusScroll(active: boolean) {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const bodyY = useRef<number | null>(null);
  const focusY = useRef<number | null>(null);
  const lastY = useRef<number | null>(null);
  const userMoved = useRef(false);
  const reduceMotion = useRef(false);

  useEffect(() => {
    if (!active) return;
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled?.()
      .then((on) => {
        if (live) reduceMotion.current = on;
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [active]);

  const scroll = useCallback(() => {
    if (!active || userMoved.current || bodyY.current === null || focusY.current === null) return;
    const y = Math.max(0, bodyY.current + focusY.current - MARGIN);
    if (y === lastY.current) return;
    lastY.current = y;
    scrollRef.current?.scrollTo({ y, animated: !reduceMotion.current });
  }, [active]);

  const onBodyLayout = useCallback(
    (e: LayoutChangeEvent) => {
      bodyY.current = e.nativeEvent.layout.y;
      scroll();
    },
    [scroll],
  );
  const onFocusLayout = useCallback(
    (y: number) => {
      focusY.current = y;
      scroll();
    },
    [scroll],
  );
  const onScrollBeginDrag = useCallback(() => {
    userMoved.current = true;
  }, []);

  return { scrollRef, onBodyLayout, onFocusLayout, onScrollBeginDrag };
}
