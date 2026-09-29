import { buildRows, englishInstructionBlocks, type SiddurRow } from '../siddurReader';
import { parseSegment } from '../siddurText';
import samples from './fixtures/siddur-english-instructions.json';

// Sefaria v3 samples fetched 2026-09-29; English: Metsudah Siddur, Avrohom Davis,
// Metsudah Publications, 1981 (CC BY). Refs are recorded in the fixture.
const row = (he: string, en: string): SiddurRow => ({
  key: 'sample', index: 1, insert: false,
  he: parseSegment(he, 'he'), en: parseSegment(en, 'en'),
});
const text = (seg: ReturnType<typeof parseSegment>) => seg.runs.map((r) => r.text).join('').trim();

describe('englishInstructionBlocks', () => {
  it.each([0, 2])('keeps the Hebrew prayer and translates only the leading instruction (%s)', (i) => {
    const original = row(samples[i].he, samples[i].en);
    const blocks = englishInstructionBlocks(original);
    expect(blocks.map((b) => b.lang)).toEqual(['en', 'he']);
    expect(text(blocks[0].seg)).toBe(i === 0 ? 'During the Ten Days of Penitence add:' : 'On Chanukah:');
    expect(blocks[0].seg.kind).toBe('instruction');
    expect(blocks[1].seg.runs).toEqual(original.he!.runs.slice(1).filter((r) => r.text.trim()));
    expect(blocks[0].seg.footnotes).toEqual([]);
    expect(original.he!.runs[0].style).toBe('instruction');
  });

  it.each([1, 3])('shows the whole English instruction, including unitalicised words (%s)', (i) => {
    const original = row(samples[i].he, samples[i].en);
    const blocks = englishInstructionBlocks(original);
    expect(blocks).toEqual([{ lang: 'en', seg: { ...original.en, kind: 'instruction' } }]);
  });

  it('never shows an English prayer, even without Hebrew', () => {
    const original = row('תפילה', 'Prayer');
    expect(englishInstructionBlocks(original)).toEqual([{ lang: 'he', seg: original.he }]);
    expect(englishInstructionBlocks({ ...original, he: null })).toEqual([]);
  });

  it('keeps Hebrew instructions when English is missing, blank, or has no leading instructions', () => {
    const sample = samples[0];
    for (const en of ['', ' ', 'Remember us']) {
      const blocks = englishInstructionBlocks(row(sample.he, en));
      expect(blocks.map((b) => b.lang)).toEqual(['he', 'he']);
      expect(text(blocks[0].seg)).toBe('בעשי"ת:');
    }
    const original = row(samples[3].he, ' ');
    expect(englishInstructionBlocks(original)[0]).toEqual({ lang: 'he', seg: { ...original.he, kind: 'instruction' } });
  });

  it('uses English for bundled notes and all-instruction heading rows', () => {
    const original = row('<small>הוראה</small>', 'Instruction');
    expect(englishInstructionBlocks({ ...original, note: true })[0].lang).toBe('en');
    expect(englishInstructionBlocks({ ...original, he: { ...original.he!, kind: 'heading' } })[0].lang).toBe('en');
  });

  it('respects hebrewOnly sections', () => {
    const rows = buildRows(samples[3], {
      include: true,
      section: { id: 'hallel', titleHe: 'הלל', titleEn: 'Hallel', ref: 'Hallel', hebrewOnly: true },
    }, { nikud: true, kabbalisticName: false });
    expect(rows[0].en).toBeNull();
    expect(englishInstructionBlocks(rows[0])[0].lang).toBe('he');
  });
});
