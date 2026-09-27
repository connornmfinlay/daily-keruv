# Daily Keruv — Product Brief

Source of truth for what we are building. Any agent (Claude, Codex, on any machine)
must read this before planning or implementing. Update it when the user changes direction;
do not silently drift from it.

## Who and why
A daily companion app for the user and their girlfriend as they grow closer to Judaism
("keruv" = drawing near). Tone: warm, encouraging, never preachy or guilt-inducing.
Beginner-friendly, but respectful and accurate.

## Core features (user's original request)
1. **Mitzvot** — a browsable list of mitzvot, plus a new "mitzvah of the day" every day.
2. **Kashrut reminders** — reminders of kosher rules.
3. **Prayer reminders** — nudges to daven (Shacharit, Mincha, Maariv, brachot, etc.).
4. **Zmanim by location** — prayer times computed from the user's location and timezone
   (sunrise, sunset, latest Shema, candle lighting, havdalah, etc.).
5. **Parsha of the week** — recap + explanation of the weekly Torah portion.
6. **Game-like and satisfying** — streaks, points/XP, levels, badges, progress rings,
   completion animations, gentle haptics/sounds. Rewarding, not addictive or shaming.
7. **Look & feel** — colours of Israel (blue and white, flag blue ~#0038B8) with a
   first-class **dark mode**.
8. **Bite-sized text study** — read short chunks of the actual books (Torah, Tanach,
   Pirkei Avot, Mishnah, siddur, etc.) a little at a time, tracking progress.
9. **Dedicated sections** — a **Shabbat** section (rules/halachot) and a **Kashrut**
   section. **Daily interesting facts** from both pop up on the home screen.
10. **Bilingual** — full **Hebrew and English** UI and content, including RTL layout for Hebrew.
11. **Tradition setting** — choose **Ashkenazi** or **Sephardi** customs; content, nusach,
    and rulings adapt where the traditions differ (e.g. kitniyot on Pesach, waiting
    times between meat and dairy, nusach of prayers).
12. **Kavanah lessons — a BIG section.** Structured lessons on intention/focus in prayer
    and mitzvot: learning paths with units, short lessons, reflections, and practice
    exercises. Treat this as a flagship area, not an afterthought.

## Guiding principles
- **Accuracy over invention.** Halachic, textual and calendar content must come from
  reputable sources (e.g. Sefaria for texts, Hebcal / KosherZmanim-style calculations for
  zmanim and parsha). Never have the model fabricate halacha or quotes. Where practice
  varies, say so and suggest asking a rabbi.
- **Privacy.** Location and personal progress stay on-device unless the user opts in.
  No secrets or API keys committed to the repo.
- **Two people.** Built for a couple; keep room for shared/partner features
  (see open questions).
- **Small daily habit.** Home screen should be doable in a couple of minutes a day.

## Home screen (sketch)
- Greeting + Hebrew date, today's zmanim (next prayer highlighted)
- Mitzvah of the day
- Daily Shabbat fact + daily Kashrut fact cards
- Today's bite-sized reading + kavanah lesson
- Streak / XP / level progress
- Parsha of the week card

## Open questions (ask the user before deciding)
- Platform & stack: mobile (React Native/Expo?), web/PWA, or both?
- Shared couple features: shared streaks, partner nudges, syncing between two devices?
- Offline-first content bundle vs. fetching from APIs?
- Notification schedule & quiet hours (and no notifications on Shabbat/Yom Tov?).
- Which books to include first for bite-sized reading?

## Status
- Stack: not chosen yet. `scripts/check.sh` auto-detects Node once `package.json` exists.
- Work is planned by the orchestrator into `.work/tasks/*.md` (see `AGENTS.md`).
