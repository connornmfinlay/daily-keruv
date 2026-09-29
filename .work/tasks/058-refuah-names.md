# Healing blessing: names of the sick, filled into the prayer
Status: done
Blocked by: 057 (reuses its bundled-row mechanism in siddurReader)

## Goal
User request (2026-09-29): "add a place to add names for when you read the blessing for healing, it fills it in". Let the user keep a private list of people to pray for; in Refa'einu (Shacharit, Mincha, Maariv, both nusachim) the prayer for the sick shows with their names filled in.

## Acceptance criteria
- Store `src/state/refuahNames.ts` (zustand + AsyncStorage, on-device only, never synced): entries `{ id, name, parentName, gender: 'm'|'f', active: boolean }`; add, edit, remove, toggle active. Pure formatting in `src/lib/refuah.ts` with unit tests:
  - Hebrew: each entry `לַחוֹלֶה {name} בֶּן {parent}` / `לַחוֹלָה {name} בַּת {parent}`, joined with ` וְ` + next (e.g. `לַחוֹלֶה א בֶּן ב וְלַחוֹלָה ג בַּת ד`).
  - English: `for the ailing {name} son of {parent}` / `daughter of`, joined with ", and ".
  - Empty list → null (show the source's placeholder text unchanged).
- Ashkenaz: the Metsudah Healing node already has the insert: segment 2 is the instruction, segment 3 is `יְהִי רָצוֹן … לַחוֹלֶה (פלוני/פלונית) בֶּן/בַּת (פלונית) בְּתוֹךְ שְׁאָר חוֹלֵי יִשְׂרָאֵל` (English: `for the ailing (<i>name</i>) son/daughter of (<i>mother’s name</i>)`). Replace the placeholder span in both languages with the formatted names (match `לַחוֹלֶה (פלוני/פלונית) בֶּן/בַּת (פלונית)` after stripping nikud, tolerant of spacing; English from `for the ailing` to `mother’s name</i>)`). Verify against the live text of all three services.
- Edot: the Healing blessing is inside one segment of the Amidah (`… לְכָל־מַכּוֹתֵֽינוּ. כִּי אֵל רוֹפֵא רַחְמָן וְנֶֽאֱמָן אָֽתָּה…`) and has no printed insert. Insert a bundled row, only when names exist, by splitting that segment before `כי אל רופא` (Edot) into two rows with our insert between them. Bundled text in `src/content/siddur/refuahInsert.json` (he with nikud + en), the standard formula `יְהִי רָצוֹן מִלְּפָנֶיךָ יְהֹוָה אֱלֹהַי וֵאלֹהֵי אֲבוֹתַי, שֶׁתִּשְׁלַח מְהֵרָה רְפוּאָה שְׁלֵמָה מִן הַשָּׁמַיִם, רְפוּאַת הַנֶּפֶשׁ וּרְפוּאַת הַגּוּף, {names} בְּתוֹךְ שְׁאָר חוֹלֵי יִשְׂרָאֵל` with its source (personal requests in the relevant blessing: SA OC 119:1). `- NOTE: verify` the Sephardi wording against a printed Edot siddur.
- The rows with names are marked like today's inserts (gold marker) and are followed by a small "Edit names" link; when the list is empty, the Healing section shows an "Add names for a refuah shelemah" link (both nusachim) under the source instruction.
- Screen `app/refuah-names.tsx` (opened from those links and from Settings → Siddur/Text style row): list with add/edit/delete/active switch; name fields accept Hebrew (RTL input); short explainer: "Use the Hebrew name and the mother's Hebrew name" + "Names stay on this phone". Full en/he i18n.
- Screen test for adding a name and seeing it in the Healing section (mock text like existing siddur screen tests).
- `scripts/check.sh` passes.

## Files likely touched
- src/state/refuahNames.ts, src/lib/refuah.ts, src/content/siddur/refuahInsert.json, src/lib/siddurReader.ts, src/components/siddur/SiddurReader.tsx, src/components/siddur/SiddurRowView.tsx, app/refuah-names.tsx, app/settings.tsx or app/text-style.tsx (entry row), src/i18n/en.json, src/i18n/he.json, tests

## Out of scope
- Syncing names with the partner. Notifications. Other blessings.

- NOTE: verify the Sephardi (Edot) refuah wording in src/content/siddur/refuahInsert.json against a printed Edot HaMizrach siddur.

- NOTE: The Ashkenaz source's own request segment (Healing 3) parses as a collapsed 'note' until names are filled in; the add-names link sits above it.
