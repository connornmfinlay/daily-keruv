/**
 * Minimal Hebrew Wikisource (he.wikisource.org) fetcher, for texts Sefaria lacks under a free
 * licence (e.g. Mishnah Berurah simanim 1–186). Wikisource text is CC BY-SA 4.0: credit it.
 * Network access is refused during a rest window (Shabbat / Yom Tov).
 */
import { RestWindowError, stripHtml, type FetchLike, type SefariaText } from './sefaria';

export const WIKISOURCE_API_URL = 'https://he.wikisource.org/w/api.php';
export const WIKISOURCE_LICENSE = 'CC-BY-SA 4.0';
export const WIKISOURCE_VERSION = 'Hebrew Wikisource';
/** Text-store refs with this prefix are fetched from Wikisource (the rest is the page title). */
export const WIKISOURCE_REF_PREFIX = 'wikisource:';

const ONES = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'];
const TENS = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'];
const HUNDREDS = ['', 'ק', 'ר', 'ש', 'ת'];

/**
 * A number (1–999) in Hebrew letters without geresh/gershayim, as used in Wikisource page
 * titles: 15 → טו, 16 → טז (not the Name), 186 → קפו.
 */
export function gematria(n: number): string {
  if (!Number.isInteger(n) || n < 1 || n > 999) throw new RangeError(`gematria: ${n} out of range`);
  let hundreds = Math.floor(n / 100);
  let out = '';
  while (hundreds > 4) {
    out += 'ת';
    hundreds -= 4;
  }
  out += HUNDREDS[hundreds];
  const rest = n % 100;
  if (rest === 15) return `${out}טו`;
  if (rest === 16) return `${out}טז`;
  return out + TENS[Math.floor(rest / 10)] + ONES[rest % 10];
}

/** Wikisource page title of a Mishnah Berurah siman. */
export function mishnahBerurahPage(siman: number): string {
  return `משנה ברורה על אורח חיים ${gematria(siman)}`;
}

export function buildParseUrl(page: string): string {
  const params = [
    ['action', 'parse'],
    ['page', page],
    ['prop', 'text'],
    ['format', 'json'],
    ['formatversion', '2'],
    ['redirects', '1'],
    ['origin', '*'],
  ];
  return `${WIKISOURCE_API_URL}?${params.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}`;
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decodeEntities(s: string): string {
  return s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

/** Paragraphs of a parsed Wikisource page: <p>/<dd>/<li> blocks, tags stripped (b/i/br kept). */
export function paragraphsFromHtml(html: string): string[] {
  const cleaned = html
    .replace(/<(style|script)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<sup\b[^>]*class="[^"]*reference[^"]*"[^>]*>[\s\S]*?<\/sup>/gi, '')
    .replace(/<span\b[^>]*class="[^"]*mw-editsection[^"]*"[^>]*>[\s\S]*?<\/span>\s*<\/span>/gi, '');
  const out: string[] = [];
  for (const m of cleaned.matchAll(/<(p|dd|li)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const text = decodeEntities(stripHtml(m[2])).replace(/\s+/g, ' ').trim();
    if (text && text !== '<br>') out.push(text);
  }
  return out;
}

export type FetchWikisourceOptions = {
  isRestNow: () => boolean;
  fetch?: FetchLike;
};

/** Fetches one Wikisource page as Hebrew-only text (no English on Wikisource). */
export async function fetchWikisourcePage(page: string, opts: FetchWikisourceOptions): Promise<SefariaText> {
  if (opts.isRestNow()) throw new RestWindowError();
  const doFetch: FetchLike = opts.fetch ?? ((url) => fetch(url));
  const res = await doFetch(buildParseUrl(page));
  if (!res.ok) throw new Error(`Wikisource request failed (${res.status}) for ${page}`);
  const body = (await res.json()) as { parse?: { text?: unknown }; error?: { code?: string } };
  if (body.error || typeof body.parse?.text !== 'string') {
    throw new Error(`Wikisource page unavailable (${body.error?.code ?? 'no text'}): ${page}`);
  }
  return {
    ref: `${WIKISOURCE_REF_PREFIX}${page}`,
    he: paragraphsFromHtml(body.parse.text),
    en: [],
    heVersion: WIKISOURCE_VERSION,
    license: WIKISOURCE_LICENSE,
  };
}
