# Sefaria task (for a local agent)

You are running on the user's machine because the cloud container can't reach
sefaria.org (the proxy returns 403). **Do only this task, then stop.** The cloud orchestrator
(Claude) picks up everything else from your output.

## Setup
```bash
git fetch origin && git checkout claude/eager-volta-9vva92 && git pull
npm ci                      # needed only for scripts/check.sh
curl -sS -o /dev/null -w "%{http_code}\n" https://www.sefaria.org/api/v3/texts/Berakhot.31a   # expect 200
```
Useful endpoints:
- Text: `https://www.sefaria.org/api/v3/texts/<Ref>?version=hebrew&version=english`
- All versions and licences: `https://www.sefaria.org/api/texts/versions/<Index title>`
- Index and structure: `https://www.sefaria.org/api/v2/raw/index/<Index title>`
- Search titles: `https://www.sefaria.org/api/name/<query>`

Context: `docs/PRODUCT.md` is the product brief, and `AGENTS.md` describes the workflow.
The facts were written from memory while Sefaria was blocked, so treat every citation as
unverified.

## Rules
- **Allowed edits:** only `src/content/kashrutFacts.json`, `src/content/shabbatFacts.json`,
  `src/content/mitzvot.json`, and the new report `.work/research/sefaria.md`.
- Don't apply or edit anything in `.work/pending/`, `.work/tasks/`, or any code under `src/`
  or `app/`. Record findings about those in the report instead.
- When you fix a fact, keep `en` and `he` in step, keep the JSON shape and `id`s unchanged,
  and keep the house style (short, plain sentences).
- Don't paste long copyrighted translations into the repo. Short citations and the licence
  names are all we need.
- No secrets or API keys (Sefaria needs none).

## Part A: verify citations in bundled content (required)
Check each item against the actual text on Sefaria. Fix the `source` field (and the fact
itself, if the text doesn't support it).

1. `kashrutFacts.json` `bishul-yisrael-ashkenazi` and `bishul-yisrael-sephardi`: both cite
   YD 113:7. Confirm which se'if the Mechaber and the Rema (lighting the fire is enough) are in.
2. `kashrutFacts.json` `glatt`: cites "Yoreh De'ah 39" with no se'if. Find the se'if
   (probably 39:10) where the Mechaber requires chalak / Beit Yosef.
3. `shabbatFacts.json` `kiddush-on-bread`: cites OC 272:9. Confirm it.
4. Then sweep every other `source` field in the three JSON files (19 kashrut, 16 Shabbat,
   43 mitzvot). Check that each ref exists and says what the fact claims. For Chumash refs,
   a quick look is enough.
5. **Pending 019** (`.work/pending/019.patch` adds `src/content/kavanah/foundations.json`).
   Read it with `git apply --stat` / `grep`, but don't apply it. Check these, and record the
   exact corrected ref and wording in the report:
   - SA OC 63:4: does the lesson's paraphrase match?
   - Rambam, Hilchot Tefillah 4:15–16: does the lesson's claim match?
   - the covering-the-eyes lesson cites Berakhot 13b. Confirm it, and confirm the SA siman
     to add (probably OC 61:5).
   - any other `ref` in that file that looks wrong. List them.

## Part B: licensing and availability (required, research only)
For each item below, record: Sefaria index title; Hebrew version title and licence; English
version title and licence; whether it's complete; and notes. "Freely licensed" means CC0,
Public Domain, CC-BY or CC-BY-SA. Flag CC-BY-NC and "copyrighted, used with permission" as
**not usable**.

1. **Siddur, Nusach Ashkenaz, weekday.** Hebrew and English. Try `Siddur Ashkenaz`.
2. **Siddur, Edot HaMizrach (Sephardi), weekday.** Hebrew and English. Try
   `Siddur Edot HaMizrach` and `Siddur Sefard`.
3. Is there a transliteration of Shema, the Kaddish responses and the Amidah opening, with
   a usable licence?
4. **Books:**
   - Talmud Bavli (e.g. Berakhot)
   - Midrash Rabbah (e.g. Bereishit Rabbah)
   - Midrash Tanchuma
   - Tanya
   - Orot (Rav Kook)
   - Shulchan Aruch Orach Chaim, and whether the Rema's glosses are in the same text or
     separate
   - Mishnah Berurah
5. If there's no free English for any item, say so plainly. The orchestrator raises this
   with the user. Don't decide yourself.

## Part C: siddur structure map (required, research only)
The next task is "siddur text structure (Sefaria refs per nusach)". For the two siddurim you
chose in B1 and B2, record the node path / ref for each of these (from the index schema):

- Shacharit, broken down as:
  - Birchot HaShachar
  - Pesukei DeZimra
  - Shema and its brachot
  - Amidah
  - Tachanun
  - Hallel
  - Kriat HaTorah (Mon/Thu)
  - Ashrei / U'va LeTzion
  - Aleinu
- Mincha, including the Amidah and Tachanun
- Maariv, including the Amidah and Sefirat HaOmer
- Kriat Shema al HaMita
- Birkat HaMazon
- Me'ein Shalosh
- Asher Yatzar
- Brachot on food
- Tefilat HaDerech

Also record where the calendar inserts live, if they're separate nodes: Ya'aleh V'Yavo, Al
HaNissim (Chanukah/Purim), Aneinu, Aseret Yemei Teshuva changes, Mashiv HaRuach/Morid HaTal,
and V'Ten Tal U'Matar/V'Ten Beracha.

Fetch one real Amidah segment per nusach. Note the markup you see in `he`/`en`: footnote
tags (`<sup>`, `<i class="footnote">`), HTML entities (`&nbsp;`, `&thinsp;`), and small
instructions. Also note whether segments follow phrase lines, which matters for the
line-break layout. Save the two raw JSON responses as
`.work/research/sefaria-sample-ashkenaz.json` and `.work/research/sefaria-sample-edot.json`
(only a short segment each).

## Output: `.work/research/sefaria.md`
Use these sections: `## A. Citation fixes` (a table: file, id, old source, new source,
change to text: yes/no); `## A5. Pending 019 corrections`; `## B. Licences` (a table);
`## C. Siddur structure` (one sub-table per nusach, with refs you can paste as-is);
`## Markup notes`; `## Open questions for the user`. Keep it factual and under ~250 lines.

## Finish
```bash
scripts/check.sh            # must print CHECK: PASS (content tests read these JSONs)
git add src/content .work/research
git commit -m "Verify content citations against Sefaria; research siddur/book licences and structure"
git push -u origin claude/eager-volta-9vva92
```
Then stop, and tell the user in 3 lines or fewer: how many citations you fixed, whether a
freely licensed English siddur exists for each nusach, and any open questions.
