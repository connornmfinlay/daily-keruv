// Shabbat & Yom Tov rest windows (candle lighting -> havdalah), calculated with @hebcal/core.
// Pure TypeScript: no React imports.
import { flags, HDate, HebrewCalendar } from "@hebcal/core";

import { getZmanim, Loc } from "./calendar";

export type RestKind = "shabbat" | "yomtov" | "both";

export type RestWindow = { start: Date; end: Date; kind: RestKind; id: string };

export type RestOpts = {
  /** Minutes before sunset on erev Shabbat/Yom Tov that the window opens. */
  candleLightingMinutes: number;
  /** Minutes after sunset on the last rest day that the window closes; 0 = tzeit (8.5°). */
  havdalahMinutes: number;
};

const MIN_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MIN_MS;
// A run of consecutive rest days is at most 3 long (2-day Yom Tov + Shabbat), so scanning
// this many extra days either side of the range always sees every overlapping window whole.
const SCAN_PAD_DAYS = 4;

type Day = { y: number; m: number; d: number }; // m is 1-based

function dayIn(date: Date, timeZone: string): Day {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);
  const get = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value);
  return { y: get("year"), m: get("month"), d: get("day") };
}

function addDays(day: Day, n: number): Day {
  const t = new Date(Date.UTC(day.y, day.m - 1, day.d + n));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

/** An instant at local noon of the civil day in `timeZone` (right for UTC-12..UTC+14). */
function anchor(day: Day, timeZone: string): Date {
  const utcNoon = Date.UTC(day.y, day.m - 1, day.d, 12);
  const p = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
  }).formatToParts(new Date(utcNoon));
  const g = (t: string) => Number(p.find((x) => x.type === t)?.value);
  const asUtc = Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"));
  return new Date(utcNoon - (asUtc - utcNoon));
}

function iso(day: Day): string {
  return `${day.y}-${String(day.m).padStart(2, "0")}-${String(day.d).padStart(2, "0")}`;
}

function restDay(
  day: Day,
  israel: boolean,
): { shabbat: boolean; yomtov: boolean } {
  const shabbat = new Date(Date.UTC(day.y, day.m - 1, day.d)).getUTCDay() === 6;
  // HDate reads the device-local y/m/d of a Date, so build one at device-local noon.
  const hd = new HDate(new Date(day.y, day.m - 1, day.d, 12));
  const events = HebrewCalendar.getHolidaysOnDate(hd, israel) ?? [];
  const yomtov = events.some((e) => (e.getFlags() & flags.CHAG) !== 0);
  return { shabbat, yomtov };
}

function windowStart(erev: Day, loc: Loc, opts: RestOpts): Date {
  const sunset = getZmanim(anchor(erev, loc.timeZone), loc).sunset;
  // No sunset (polar day/night): fall back to the anchor instant so the window still exists.
  const base = sunset ?? anchor(erev, loc.timeZone);
  return new Date(base.getTime() - opts.candleLightingMinutes * MIN_MS);
}

function windowEnd(last: Day, loc: Loc, opts: RestOpts): Date {
  const z = getZmanim(anchor(last, loc.timeZone), loc);
  if (opts.havdalahMinutes > 0 && z.sunset) {
    return new Date(z.sunset.getTime() + opts.havdalahMinutes * MIN_MS);
  }
  return z.tzeit ?? z.sunset ?? new Date(anchor(last, loc.timeZone).getTime() + DAY_MS / 4);
}

/**
 * Every Shabbat / Yom Tov window overlapping [from, to], in start order. Contiguous rest
 * days (e.g. 2-day Yom Tov, Yom Tov next to Shabbat) are merged into one window. Yom Tov
 * means a day on which melacha is forbidden (hebcal CHAG), per `loc.israel`.
 */
export function getRestWindows(
  from: Date,
  to: Date,
  loc: Loc,
  opts: RestOpts,
): RestWindow[] {
  const first = addDays(dayIn(from, loc.timeZone), -SCAN_PAD_DAYS);
  const last = addDays(dayIn(to, loc.timeZone), SCAN_PAD_DAYS);
  const windows: RestWindow[] = [];
  let run: { first: Day; last: Day; shabbat: boolean; yomtov: boolean } | null =
    null;

  const close = () => {
    if (!run) return;
    const kind: RestKind =
      run.shabbat && run.yomtov ? "both" : run.shabbat ? "shabbat" : "yomtov";
    const erev = addDays(run.first, -1);
    windows.push({
      start: windowStart(erev, loc, opts),
      end: windowEnd(run.last, loc, opts),
      kind,
      id: `${iso(erev)}-${kind}`,
    });
    run = null;
  };

  for (let day = first; iso(day) <= iso(last); day = addDays(day, 1)) {
    const r = restDay(day, loc.israel);
    if (!r.shabbat && !r.yomtov) {
      close();
      continue;
    }
    if (run) {
      run.last = day;
      run.shabbat ||= r.shabbat;
      run.yomtov ||= r.yomtov;
    } else {
      run = { first: day, last: day, ...r };
    }
  }
  close();

  return windows.filter((w) => w.start <= to && w.end > from);
}

/** The rest window in effect at `now` (start inclusive, end exclusive), or null. */
export function isInRestWindow(
  now: Date,
  loc: Loc,
  opts: RestOpts,
): RestWindow | null {
  return (
    getRestWindows(now, now, loc, opts).find(
      (w) => w.start <= now && now < w.end,
    ) ?? null
  );
}

/** The next rest window that starts after `now` (a window already in effect is skipped). */
export function nextRestWindow(
  now: Date,
  loc: Loc,
  opts: RestOpts,
): RestWindow {
  const horizon = new Date(now.getTime() + 14 * DAY_MS);
  const next = getRestWindows(now, horizon, loc, opts).find(
    (w) => w.start > now,
  );
  if (!next) throw new Error("no rest window found within 14 days");
  return next;
}

/**
 * This week's Shabbat: the window that includes a Shabbat and is in effect at `now`, or else
 * the next one. Yom Tov-only windows are skipped; a Yom Tov merged with Shabbat is kept whole.
 */
export function upcomingShabbat(
  now: Date,
  loc: Loc,
  opts: RestOpts,
): RestWindow {
  const horizon = new Date(now.getTime() + 14 * DAY_MS);
  const w = getRestWindows(now, horizon, loc, opts).find(
    (r) => r.kind !== "yomtov" && r.end > now,
  );
  if (!w) throw new Error("no Shabbat found within 14 days");
  return w;
}
