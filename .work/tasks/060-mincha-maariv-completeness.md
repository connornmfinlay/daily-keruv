# Mincha and Maariv: missing sections
Status: done
Blocked by: 056 (same content files and new flags)

## Goal
User request (2026-09-29): "make sure the siddur has everything in it". Add the weekday sections the source siddurim have but the app is missing, in source order.

## Acceptance criteria
- Ashkenaz Mincha: Ashrei → Half Kaddish (`Kaddish, Half Kaddish`) → Amidah (add Birkat Kohanim node, shown only on fast days: `aneinu`) → Avinu Malkeinu (`Weekday, Minchah, Post Amidah, Avinu Malkenu`; Ten Days of Repentance and fast days, when tachanun is said) → Tachanun → Kaddish Shalem → Alenu → Mourner's Kaddish. Check the Mincha Vidui node and include it with the same condition as Shacharit if the text is there.
- Ashkenaz Maariv: Vehu Rachum → Barchu → Blessings of the Shema → Amidah → Kaddish Shalem → Additions for Motza'ei Shabbat (Viyehi Noam, Veyiten Lekha; only on Saturday night — check how `weekday` is computed for Maariv in SiddurReader and add a condition that is true only after Shabbat ends) → Sefirat HaOmer → Alenu → Mourner's Kaddish → LeDavid (`ledavid` flag).
- Edot Mincha/Arvit: compare with the Sefaria index (`Weekday Mincha`: Offerings, Amida, Vidui, Alenu; `Weekday Arvit`: Barchu, The Shema, Amidah, Alenu) and confirm nothing is missing inside those nodes (e.g. Kaddish, Ashrei inside Offerings); add Arvit's Sefirat HaOmer placement per the source.
- Fetch each new ref live once; tests for the new conditions (Motza'ei Shabbat additions only on Saturday night; Avinu Malkeinu at Mincha on a fast day, not on Friday).
- `scripts/check.sh` passes.

## Files likely touched
- src/content/siddur/ashkenaz.ts, src/content/siddur/edot.ts, src/lib/siddur.ts, src/lib/siddurFlags.ts, tests

## Out of scope
- Shacharit (056), new services (061).

- NOTE: Live Sefaria index/text audit (2026-09-29): fetched all new Ashkenaz refs and all eight Edot Mincha/Arvit leaves plus Counting of the Omer. Ashkenaz Mincha Vidui and 13 Middot is empty, so omitted. Generic Half Kaddish has Daat Hebrew only and is pinned to that PD version.
- NOTE: Veyiten Lekha is blocked by the product brief's freely licensed text requirement: the live text endpoint lists only "Siddur Veshinantam " with license "unknown"; explicitly fetching Daat returns empty Hebrew, and Metsudah is unavailable. Omitted pending a licensed source. Viyehi Noam is available in Metsudah.
- NOTE: Edot's existing Omer section remains immediately before Alenu. Offerings includes Ashrei and Half Kaddish; Mincha Vidui includes Full Kaddish, closing psalms and Mourner's Kaddish; Arvit Amidah includes the Saturday-night passages, Full Kaddish, Psalm 121, Mourner's Kaddish and Barchu. Added segment conditions so these closing prayers are not lost when Tachanun is omitted and Saturday-night passages are not shown every night.
