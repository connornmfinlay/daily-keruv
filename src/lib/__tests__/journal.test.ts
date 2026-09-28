import {
  entryTitle,
  exportText,
  groupByDate,
  JOURNAL_PROMPT_KEYS,
  monthAgo,
  promptKeyFor,
  resurfaced,
  yearAgo,
  type JournalEntry,
} from '../journal';

const entry = (id: string, date: string, text = id): JournalEntry => ({
  id,
  date,
  kind: 'mitzvah',
  refId: 'm1',
  text,
});

describe('promptKeyFor', () => {
  it('rotates through every prompt on consecutive days', () => {
    const days = ['2026-09-25', '2026-09-26', '2026-09-27', '2026-09-28'];
    const keys = days.map(promptKeyFor);
    expect(new Set(keys.slice(0, 3)).size).toBe(JOURNAL_PROMPT_KEYS.length);
    expect(keys[3]).toBe(keys[0]);
  });

  it('is stable for a given day', () => {
    expect(promptKeyFor('2026-09-28')).toBe(promptKeyFor('2026-09-28'));
  });
});

describe('monthAgo / yearAgo', () => {
  it('goes back one month, across the year boundary too', () => {
    expect(monthAgo('2026-09-28')).toBe('2026-08-28');
    expect(monthAgo('2026-01-15')).toBe('2025-12-15');
  });

  it('clamps to the length of the earlier month', () => {
    expect(monthAgo('2026-03-31')).toBe('2026-02-28');
    expect(monthAgo('2024-03-31')).toBe('2024-02-29');
  });

  it('goes back one year, clamping 29 Feb', () => {
    expect(yearAgo('2026-09-28')).toBe('2025-09-28');
    expect(yearAgo('2024-02-29')).toBe('2023-02-28');
  });
});

describe('resurfaced', () => {
  const entries = [
    entry('a', '2026-08-28'),
    entry('b', '2025-09-28'),
    entry('c', '2026-09-27'),
    entry('d', '2025-09-28', 'second'),
  ];

  it('finds entries from this day last month and last year', () => {
    const r = resurfaced(entries, '2026-09-28');
    expect(r.lastMonth.map((e) => e.id)).toEqual(['a']);
    expect(r.lastYear.map((e) => e.id)).toEqual(['b', 'd']);
  });

  it('returns nothing when there is no match', () => {
    expect(resurfaced(entries, '2026-10-01')).toEqual({ lastMonth: [], lastYear: [] });
  });
});

describe('groupByDate', () => {
  it('lists the newest day first', () => {
    const groups = groupByDate([entry('a', '2026-09-01'), entry('b', '2026-09-03'), entry('c', '2026-09-01')]);
    expect(groups.map((g) => g.date)).toEqual(['2026-09-03', '2026-09-01']);
    expect(groups[1].entries.map((e) => e.id)).toEqual(['a', 'c']);
  });
});

describe('exportText', () => {
  it('writes a plain-text list, oldest first', () => {
    const text = exportText([entry('b', '2026-09-03', 'later'), entry('a', '2026-09-01', 'first')], {
      title: 'Journal',
      kindLabel: () => 'Mitzvah',
      lang: 'en',
    });
    expect(text).toBe('Journal\n\n1 September 2026 · Mitzvah\nfirst\n\n3 September 2026 · Mitzvah\nlater');
  });
});

describe('entryTitle', () => {
  it('resolves a mitzvah title in both languages', () => {
    expect(entryTitle({ kind: 'mitzvah', refId: 'shema' }, 'en')).toBe('Saying the Shema');
    expect(entryTitle({ kind: 'mitzvah', refId: 'shema' }, 'he')).toBe('קריאת שמע');
  });

  it('resolves a Kavanah lesson title in both languages', () => {
    const ref = { kind: 'kavanah', refId: 'foundations-what-intention' } as const;
    expect(entryTitle(ref, 'en')).toBe('Mitzvot need intention');
    expect(entryTitle(ref, 'he')).toBe('מצוות צריכות כוונה');
  });

  it('returns null when the ref no longer exists', () => {
    expect(entryTitle({ kind: 'mitzvah', refId: 'gone' }, 'en')).toBeNull();
    expect(entryTitle({ kind: 'kavanah', refId: 'gone' }, 'he')).toBeNull();
  });

  it('puts the title in the export, falling back to the generic label', () => {
    const text = exportText(
      [
        { ...entry('a', '2026-09-01', 'one'), refId: 'shema' },
        { ...entry('b', '2026-09-02', 'two'), refId: 'gone' },
      ],
      { title: 'Journal', kindLabel: () => 'Mitzvah', lang: 'en' },
    );
    expect(text).toContain('1 September 2026 · Mitzvah: Saying the Shema\none');
    expect(text).toContain('2 September 2026 · Mitzvah\ntwo');
  });
});
