import { TORAH_BOOKS } from '../torahFeed';
import { bookInsights, chapterInsight } from '../torahInsights';

describe('torahInsights', () => {
  it.each(TORAH_BOOKS.map((b) => [b.title, b.chapters] as const))('%s has an insight for each of its %i chapters', (title, chapters) => {
    const data = bookInsights(title)!;
    expect(Object.keys(data).map(Number).sort((a, b) => a - b)).toEqual(Array.from({ length: chapters }, (_, i) => i + 1));
    for (const [n, entry] of Object.entries(data)) {
      expect(entry.summary.length).toBeGreaterThan(40);
      expect(entry.insight.length).toBeGreaterThan(40);
      // No quotation marks: the insights paraphrase and never present a quote.
      expect([n, entry.summary + entry.insight]).not.toEqual([n, expect.stringMatching(/["“”]/)]);
    }
  });

  it('finds a chapter and returns null outside the Torah', () => {
    expect(chapterInsight('Genesis', 1)?.summary).toMatch(/creates the world/);
    expect(chapterInsight('Genesis', 51)).toBeNull();
    expect(chapterInsight('Joshua', 1)).toBeNull();
  });
});
