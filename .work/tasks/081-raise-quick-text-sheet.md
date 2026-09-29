# Raise the quick "Aa" text sheet
Status: done

## Goal
User (2026-09-29): "the text or the reader menu needs to be raised a few pixels so that it fits better when
it's opened". This is the "Aa" bottom sheet (`src/components/QuickTextSheet.tsx`). It sits flush at the
bottom with only `padding: spacing.md`, so on phones with a home indicator / gesture bar its last row is
cramped against or under the system bar.

## Acceptance criteria
- Pad the sheet's bottom by the safe-area bottom inset (`useSafeAreaInsets` from
  react-native-safe-area-context, already a dependency of expo-router) plus the existing `spacing.md`, so the
  sheet sits a little higher and its last row clears the system bar. Keep it compact otherwise.
- Test (mock insets) that the bottom padding includes the inset. `scripts/check.sh` prints `CHECK: PASS`.

## Files likely touched
- src/components/QuickTextSheet.tsx, its test
