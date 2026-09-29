/**
 * Minimal Sefaria v3 texts client.
 * Network access is refused during a rest window (Shabbat / Yom Tov): callers must supply `isRestNow`.
 */

export const SEFARIA_TEXTS_URL = 'https://www.sefaria.org/api/v3/texts/';

export type SefariaText = {
  ref: string;
  he: string[];
  en: string[];
  heVersion?: string;
  enVersion?: string;
  license?: string;
};

export type FetchLike = (
  url: string,
) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

export type FetchTextOptions = {
  versionHe?: string;
  versionEn?: string;
  /** Keep Sefaria's HTML as it is (siddur text is parsed at display time) instead of stripHtml. */
  raw?: boolean;
  /** Guard: when it returns true, fetchText refuses to touch the network. */
  isRestNow: () => boolean;
  /** Injectable for tests; defaults to global fetch. */
  fetch?: FetchLike;
};

export class RestWindowError extends Error {
  constructor() {
    super('Network access is disabled during a rest window');
    this.name = 'RestWindowError';
  }
}

const KEPT_TAG = /^<\s*(\/?)\s*(b|i|br)\b[^>]*?(\/?)\s*>$/i;

/** Removes all HTML tags except <b>, <i>, <br> (which are normalised, attributes dropped). */
export function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, (tag) => {
    const m = KEPT_TAG.exec(tag);
    if (!m) return '';
    const name = m[2].toLowerCase();
    if (name === 'br') return '<br>';
    return m[1] ? `</${name}>` : `<${name}>`;
  });
}

function flatten(text: unknown): string[] {
  if (typeof text === 'string') return [text];
  if (Array.isArray(text)) return text.flatMap(flatten);
  return [];
}

type V3Version = {
  text?: unknown;
  versionTitle?: string;
  language?: string;
  actualLanguage?: string;
  license?: string;
};

export function buildTextsUrl(
  ref: string,
  opts: { versionHe?: string; versionEn?: string } = {},
): string {
  const he = opts.versionHe ? `hebrew|${opts.versionHe}` : 'hebrew';
  const en = opts.versionEn ? `english|${opts.versionEn}` : 'english';
  return (
    `${SEFARIA_TEXTS_URL}${encodeURIComponent(ref)}` +
    `?version=${encodeURIComponent(he)}&version=${encodeURIComponent(en)}`
  );
}

/** True when some segment has visible text once markup is removed. */
export const hasText = (segments: string[]): boolean =>
  segments.some((s) => /\S/.test(s.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ')));

export async function fetchText(ref: string, opts: FetchTextOptions): Promise<SefariaText> {
  if (opts.isRestNow()) throw new RestWindowError();
  const doFetch: FetchLike = opts.fetch ?? ((url) => fetch(url));
  const res = await doFetch(buildTextsUrl(ref, opts));
  if (!res.ok) throw new Error(`Sefaria request failed (${res.status}) for ${ref}`);
  const body = (await res.json()) as { ref?: string; versions?: V3Version[]; error?: string };
  if (body.error) throw new Error(`Sefaria error for ${ref}: ${body.error}`);
  const versions = body.versions ?? [];
  const lang = (v: V3Version) => v.actualLanguage ?? v.language;
  const heV = versions.find((v) => lang(v) === 'he');
  const enV = versions.find((v) => lang(v) === 'en');
  const clean = opts.raw ? (t: string) => t : stripHtml;
  const licenses = [heV?.license, enV?.license].filter((l): l is string => !!l);
  const license = [...new Set(licenses)].join(' / ') || undefined;
  const he = flatten(heV?.text).map(clean);
  const en = flatten(enV?.text).map(clean);
  // An unknown version title gets a 200 with no versions: never let that be stored as the text.
  if (!hasText(he) && !hasText(en)) throw new Error(`No text from Sefaria for ${ref}`);
  return {
    ref: body.ref ?? ref,
    he,
    en,
    heVersion: heV?.versionTitle,
    enVersion: enV?.versionTitle,
    license,
  };
}
