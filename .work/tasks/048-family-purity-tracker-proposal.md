# Family purity (niddah) private tracker — PROPOSAL, needs user decision
Status: todo
Blocked by: 046

## Goal
Decide with the user whether the app should offer a private helper for the laws of taharat hamishpacha (counting days, mikveh night). This is an extremely sensitive and halachically intricate area (onot, vestot, hefsek taharor, bedikot, differing customs on the length of the count, and the halachic status of unmarried couples), so **do not implement anything until the user answers the questions below.**

## Step 1 (this task, no code): write `.work/research/family-purity.md`
- What existing apps do and what rabbinic bodies say about them.
- What can safely be automated (e.g. the calendar night of mikveh once the user enters the dates their rabbi told them; converting to Hebrew dates; sunset/tzeit times from the existing zmanim code) and what must not be (any psak, any "you are tahor" statement).
- Privacy design: data on-device only, optional passcode/biometric lock, never synced to Supabase or shared with the partner unless the user opts in per item; hidden from screenshots/app switcher; notification text that reveals nothing; cleanly deletable.
- Shabbat/Yom Tov rule: no notifications then; how a mikveh night that falls on Shabbat is handled (only informational, "ask your rabbi").
- Then stop and ask the user (via the orchestrator): (1) is this wanted at all for this couple's situation now, or should the Family guide stay educational only; (2) Ashkenazi/Sephardi customs and which rabbinic guidance to follow; (3) who can see it.

## Acceptance criteria
- The research file exists and ends with a clear recommendation and the questions above.
- No production code, no dependencies added.

## Files likely touched
- .work/research/family-purity.md

## Out of scope
- All implementation (a follow-up task is written only after the user decides).
