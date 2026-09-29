import { foundationsPath } from '../kavanah';
import { isAmidahStart, KAVANAH_NOTES, kavanahNoteFor, lessonsForSection, noteId } from '../kavanahNotes';
import { siddurContent, type Nusach, type SiddurSectionId } from '../siddur';

const REQUIRED: SiddurSectionId[] = [
  'morningBlessings',
  'asherYatzar',
  'pesukeiDezimra',
  'barchu',
  'shema',
  'amidah',
  'aleinu',
  'birkatHamazon',
  'kriatShemaAlHamita',
];

const sectionIds = (n: Nusach) =>
  new Set(
    Object.values(siddurContent(n).services)
      .flat()
      .map((s) => s.id),
  );

describe('kavanah notes', () => {
  it('has a short bilingual note for each required section', () => {
    for (const id of REQUIRED) {
      const note = kavanahNoteFor(id);
      expect(note).not.toBeNull();
      for (const text of [note!.en, note!.he]) {
        expect(text.trim().length).toBeGreaterThan(20);
        expect(text.split(/[.!?:]\s|[.!?]$/).filter((s) => s.trim()).length).toBeLessThanOrEqual(4);
      }
      if (note!.source) {
        expect(note!.source.en).toBeTruthy();
        expect(note!.source.he).toBeTruthy();
      }
    }
  });

  it('keys notes by real siddur sections', () => {
    // Barchu is its own section only in Edot HaMizrach; Ashkenaz has it inside the Shema.
    const ids = new Set([...sectionIds('ashkenaz'), ...sectionIds('edot')]);
    for (const id of Object.keys(KAVANAH_NOTES)) expect(ids.has(id as SiddurSectionId)).toBe(true);
  });

  it('returns null for a section without a note', () => {
    expect(kavanahNoteFor('tachanun')).toBeNull();
  });

  it('finds lessons whose relatedPrayer matches, in order', () => {
    const amidah = lessonsForSection(foundationsPath, 'amidah');
    expect(amidah.length).toBeGreaterThan(0);
    expect(amidah.every((l) => l.relatedPrayer === 'amidah')).toBe(true);
    expect(lessonsForSection(foundationsPath, 'aleinu')).toEqual([]);
  });

  it('offers the compass only where the Amidah starts', () => {
    expect(isAmidahStart('amidah')).toBe(true);
    expect(isAmidahStart('amidahPeace')).toBe(false);
    expect(isAmidahStart('shema')).toBe(false);
  });
});

describe('Edot Rosh Chodesh variants', () => {
  it('share the ordinary prayer\'s note and lessons', () => {
    expect(kavanahNoteFor('aleinu')).not.toBeNull();
    expect(kavanahNoteFor('aleinuRoshChodesh')).toEqual(kavanahNoteFor('aleinu'));
    expect(noteId('uvaLetzionRoshChodesh')).toBe('uvaLetzion');
    expect(lessonsForSection(foundationsPath, 'aleinuRoshChodesh')).toEqual(
      lessonsForSection(foundationsPath, 'aleinu'),
    );
  });
});

