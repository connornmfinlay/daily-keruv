# Family purity (niddah) helper: research and spec
Status: todo
Blocked by: 046

## Decision (user, 2026-09-28)
Build it, but **behind a setting the couple turns on once married**: off by default, and while off the helper is completely absent from the app (no tab, card, reminder or menu item). The educational overview in the Family guide (046) stays visible either way.

## Goal
Write the spec that task 049 implements. This is a very sensitive, halachically intricate area (onot, vestot, hefsek taharah, bedikot, shivah nekiyim, differing customs, mikveh night), so the app must **never give a psak**: it helps a person record what their rabbi told them and computes calendar dates only from inputs they enter, with a visible "ask your rabbi" everywhere.

## Acceptance criteria
- `.work/research/family-purity.md` covering:
  - What can safely be automated (dates converted between Hebrew and civil calendars, nightfall/tzeit for the saved location from the existing zmanim code, counting days from a date the user enters, a mikveh night date once the user has entered their own hefsek/counting dates) and what must not (deciding whether someone is tamei/tahor, calculating onot/vestot as a ruling, interpreting stains or medical situations). Flag every point needing a rabbi.
  - Custom differences to expose as settings, not hard-code: minimum days of niddah (5 by default in practice), seven clean days, Ashkenazi/Sephardi and other family customs, whether to count from sunset or tzeit.
  - Privacy design: data on-device only; optional lock (biometric/passcode) before opening the feature; never synced to Supabase or shared with the partner unless the user opts in per item; hidden in the app switcher/screenshots where the OS allows; notification text that reveals nothing (e.g. a neutral title); one-tap full delete.
  - Shabbat/Yom Tov rule: no notifications then; a mikveh night falling on Shabbat/Yom Tov is shown as information with "ask your rabbi" and never as instructions.
  - Sources (Shulchan Aruch Yoreh Deah 183–200 etc.) for every rule the UI states, plus suggested wording for the disclaimer and for a short "how to use this responsibly" screen.
  - The setting: name, wording ("We are married: turn on family purity features"), a confirmation, what turning it off does (hides the feature; the data is kept until the user deletes it), and that each partner decides on their own device.
  - A concrete data model and screen list for 049, plus test cases with dates (leap years, Shabbat, Israel vs. diaspora irrelevant here).
- List open questions for the user at the end, if any. Otherwise none.
- No production code, no dependencies added.

## Files likely touched
- .work/research/family-purity.md

## Out of scope
- Implementation (049).
