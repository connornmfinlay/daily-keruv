/** One chapter's AI-written insight: what happens, and something worth noticing. */
export type ChapterInsight = { summary: string; insight: string };

/** Insights per chapter number ("1", "2", ...). */
export type ChapterInsights = Record<string, ChapterInsight>;
