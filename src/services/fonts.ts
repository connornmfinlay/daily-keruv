/**
 * Hebrew reading fonts. Frank Ruhl Libre is bundled (loaded in app/_layout.tsx); the others are
 * downloaded on demand from a pinned CDN URL, saved to the document directory and kept for good,
 * then loaded from the local file. No network during a rest window (Shabbat / Yom Tov).
 */
import { Directory, File, Paths } from 'expo-file-system';
import * as Font from 'expo-font';

import { BUNDLED_HEBREW_FONT, HEBREW_FONT_FAMILIES, type HebrewFontId } from '../lib/textStyle';
import { isRestNow } from '../state/restGuard';

export type FontStatus = 'ready' | 'failed';

const CDN = 'https://cdn.jsdelivr.net/npm/@expo-google-fonts';

/** Pinned package versions (all fonts OFL-licensed). */
export const FONT_URLS: Record<Exclude<HebrewFontId, 'frankRuhl'>, string> = {
  davidLibre: `${CDN}/david-libre@0.4.1/400Regular/DavidLibre_400Regular.ttf`,
  notoSerifHebrew: `${CDN}/noto-serif-hebrew@0.4.2/400Regular/NotoSerifHebrew_400Regular.ttf`,
  notoSansHebrew: `${CDN}/noto-sans-hebrew@0.4.1/400Regular/NotoSansHebrew_400Regular.ttf`,
};

export function fontFileName(id: HebrewFontId): string {
  return `${HEBREW_FONT_FAMILIES[id]}.ttf`;
}

export type FontDeps = {
  /** Network guard: while true, nothing is downloaded. */
  isRestNow: () => boolean;
  /** Local URI of the saved font file, or null if it has not been downloaded. */
  localUri: (fileName: string) => Promise<string | null>;
  /** Downloads url to fileName and returns its local URI. */
  download: (url: string, fileName: string) => Promise<string>;
  /** Removes a (partial) file; no-op if missing. */
  remove: (fileName: string) => Promise<void>;
  loadFont: (family: string, uri: string) => Promise<void>;
};

export type FontService = {
  /** Makes the font usable; on 'failed' the reader should fall back to Frank Ruhl Libre. */
  ensureFont: (id: HebrewFontId) => Promise<FontStatus>;
  isReady: (id: HebrewFontId) => boolean;
};

export function createFontService(deps: FontDeps): FontService {
  const loaded = new Set<HebrewFontId>([BUNDLED_HEBREW_FONT]);
  const inflight = new Map<HebrewFontId, Promise<FontStatus>>();

  const load = async (id: Exclude<HebrewFontId, 'frankRuhl'>): Promise<FontStatus> => {
    const file = fontFileName(id);
    const family = HEBREW_FONT_FAMILIES[id];
    try {
      const saved = await deps.localUri(file);
      if (saved) {
        try {
          await deps.loadFont(family, saved);
        } catch (e) {
          // Unreadable file: drop it so the next attempt downloads it again.
          await deps.remove(file).catch(() => undefined);
          throw e;
        }
      } else {
        if (deps.isRestNow()) return 'failed';
        let uri: string;
        try {
          uri = await deps.download(FONT_URLS[id], file);
        } catch (e) {
          await deps.remove(file).catch(() => undefined);
          throw e;
        }
        await deps.loadFont(family, uri);
      }
      loaded.add(id);
      return 'ready';
    } catch {
      return 'failed';
    }
  };

  return {
    isReady: (id) => loaded.has(id),
    ensureFont(id) {
      // Frank Ruhl Libre is the bundled font.
      if (id === 'frankRuhl' || loaded.has(id)) return Promise.resolve('ready');
      let p = inflight.get(id);
      if (!p) {
        p = load(id).finally(() => inflight.delete(id));
        inflight.set(id, p);
      }
      return p;
    },
  };
}

/** Fonts live in `<document dir>/fonts/`, which the OS does not purge. */
function expoFontDeps(): FontDeps {
  const dir = new Directory(Paths.document, 'fonts');
  return {
    isRestNow: () => isRestNow(),
    async localUri(fileName) {
      const f = new File(dir, fileName);
      return f.exists && f.size > 0 ? f.uri : null;
    },
    async download(url, fileName) {
      if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
      const f = await File.downloadFileAsync(url, new File(dir, fileName));
      return f.uri;
    },
    async remove(fileName) {
      const f = new File(dir, fileName);
      if (f.exists) f.delete();
    },
    loadFont: (family, uri) => Font.loadAsync({ [family]: uri }),
  };
}

let defaultService: FontService | null = null;

/** App-wide font service backed by expo-file-system and expo-font. */
export function ensureFont(id: HebrewFontId): Promise<FontStatus> {
  defaultService ??= createFontService(expoFontDeps());
  return defaultService.ensureFont(id);
}
