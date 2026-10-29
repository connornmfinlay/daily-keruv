// Calendar-aware siddur flags: which inserts and variations apply to a given service.
// Pure TypeScript, offline via @hebcal/core: no React imports.
//
// Known simplifications (see task 015):
// - Purim is 14 Adar everywhere; Shushan Purim in walled cities (Jerusalem) is not modelled.
// - Modern Israeli days (Yom HaAtzmaut, Yom Yerushalayim) are not modelled: Hallel and
//   Tachanun customs for them vary widely between communities.
// - Tachanun in a house of mourning, with a chatan or at a brit milah (SA OC 131:4) is not
//   modelled: the siddur's note mentions it.
import { HDate, months } from '@hebcal/core';
import { dayIn, getZmanim, Loc } from './calendar';

export type Tradition = 'ashkenazi' | 'sephardi';
export type Service = 'shacharit' | 'mincha' | 'maariv' | 'birkatHamazon';

/** The day Ya'aleh V'Yavo names ("this Rosh Chodesh", "this Festival of Matzot"…). */
export type YaalehOccasion =
  | 'roshChodesh'
  | 'pesach'
  | 'shavuot'
  | 'sukkot'
  | 'sheminiAtzeret'
  | 'roshHashana'
  | 'yomKippur';

export type SiddurFlags = {
  /** Yaaleh Veyavo: Rosh Chodesh, Chol HaMoed and Yom Tov. */
  yaalehVeyavo: boolean;
  /** Which day Ya'aleh V'Yavo names today; null when it is not said. */
  yaalehOccasion: YaalehOccasion | null;
  alHanissim: 'chanukah' | 'purim' | null;
  hallel: 'full' | 'partial' | null;
  /**
   * Whether a bracha is said over the Hallel. Ashkenazim say one over both full and
   * partial Hallel; Sephardim say none over partial Hallel (Shulchan Aruch OC 422:2).
   */
  hallelBracha: boolean;
  /** Tachanun at this Shacharit or Mincha (see `dayReasons` for the days it is not said). */
  tachanun: boolean;
  /** Lamenatze'ach (Psalm 20) at Shacharit: for Ashkenazim its own list of days (MB 131:35). */
  lamenatzeach: boolean;
  /** Avinu Malkeinu at Shacharit or Mincha: the Ten Days, and for Ashkenazim public fasts. */
  avinuMalkeinu: boolean;
  /**
   * Second bracha of the Amidah. null = no insert: Nusach Ashkenaz outside Israel
   * omits Morid HaTal in summer, whereas Sephardim (and Ashkenazim in Israel) say it.
   */
  rainPhrase: 'mashivHaruach' | 'moridHatal' | null;
  rainRequest: 'tenTalUmatar' | 'tenBeracha';
  aseretYemeiTeshuva: boolean;
  aneinu: boolean;
  /** Saturday after nightfall, including Sunday before dawn, for Maariv only. */
  motzaeiShabbat: boolean;
  /**
   * Maariv after a Yom Tov day ends (from nightfall to dawn) into a weekday or Chol HaMoed, not
   * into Shabbat or another Yom Tov day: which kind, for Havdalah (SA OC 491:1, 624:3-4).
   */
  motzaeiYomTov: 'yomTov' | 'yomKippur' | null;
  /**
   * Motza'ei Shabbat when a Yom Tov day (Israel or diaspora per location) falls between
   * Sunday and Friday of the coming week: Ashkenazim then skip Viyehi Noam (Rema OC 295:1).
   */
  yomTovThisWeek: boolean;
  /** The Omer day counted on the night that began this Hebrew day (Maariv: tonight's count). */
  omerDay: number | null;
  isRestDay: boolean;
  /** 30th or 1st of a month (not Rosh Hashana): Musaf, Barchi Nafshi. */
  roshChodesh: boolean;
  cholHamoed: boolean;
  /** LeDavid (Psalm 27) after the service: 1 Elul to Hoshana Rabba (21 Tishrei) inclusive. */
  ledavid: boolean;
  /** The lulav is taken: 15 to 21 Tishrei (Hoshana Rabba included, Shemini Atzeret not). */
  sukkot: boolean;
  /** Which public fast today is (Shacharit and Mincha's day), e.g. for the Edot Song of the Day. */
  fastDay: 'gedaliah' | 'tevet' | 'esther' | 'tammuz' | 'av' | null;
};

const {
  NISAN,
  IYYAR,
  SIVAN,
  TAMUZ,
  AV,
  ELUL,
  TISHREI,
  CHESHVAN,
  KISLEV,
  TEVET,
  SHVAT,
  ADAR_I,
  ADAR_II,
} = months;

function localHour(date: Date, timeZone: string): number {
  const h = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: 'numeric',
    hourCycle: 'h23',
  })
    .formatToParts(date)
    .find((p) => p.type === 'hour')?.value;
  return Number(h);
}

/**
 * The Hebrew day a service belongs to. Maariv opens the Hebrew day, so Maariv said any
 * time after sunrise is tonight's Maariv (next civil day); before sunrise it is still
 * last night's. Birkat Hamazon after nightfall belongs to the next day. Shacharit and
 * Mincha always belong to the civil day.
 */
function hebrewDayFor(date: Date, loc: Loc, service: Service): HDate {
  const civil = new HDate(dayIn(date, loc.timeZone));
  if (service === 'shacharit' || service === 'mincha') return civil;
  const z = getZmanim(date, loc);
  const hour = localHour(date, loc.timeZone);
  const beforeSunrise = z.sunrise ? date < z.sunrise : hour < 6;
  if (beforeSunrise) return civil;
  if (service === 'maariv') return civil.next();
  const afterNightfall = z.tzeit ? date >= z.tzeit : hour >= 19;
  return afterNightfall ? civil.next() : civil;
}

function lastAdar(year: number): number {
  return HDate.isLeapYear(year) ? ADAR_II : ADAR_I;
}

function isShabbat(hd: HDate): boolean {
  return hd.getDay() === 6;
}

function isRoshChodesh(hd: HDate): boolean {
  const d = hd.getDate();
  return d === 30 || (d === 1 && hd.getMonth() !== TISHREI);
}

function isYomTov(hd: HDate, israel: boolean): boolean {
  const d = hd.getDate();
  switch (hd.getMonth()) {
    case NISAN:
      return d === 15 || d === 21 || (!israel && (d === 16 || d === 22));
    case SIVAN:
      return d === 6 || (!israel && d === 7);
    case TISHREI:
      return (
        d === 1 ||
        d === 2 ||
        d === 10 ||
        d === 15 ||
        d === 22 ||
        (!israel && (d === 16 || d === 23))
      );
    default:
      return false;
  }
}

function isCholHamoed(hd: HDate, israel: boolean): boolean {
  const d = hd.getDate();
  const first = israel ? 16 : 17;
  if (hd.getMonth() === NISAN) return d >= first && d <= 20;
  if (hd.getMonth() === TISHREI) return d >= first && d <= 21;
  return false;
}

/** The occasion Ya'aleh V'Yavo names on a day it is said. */
function yaalehOccasion(hd: HDate): YaalehOccasion | null {
  if (isRoshChodesh(hd)) return 'roshChodesh';
  const d = hd.getDate();
  switch (hd.getMonth()) {
    case NISAN:
      return d >= 15 && d <= 22 ? 'pesach' : null;
    case SIVAN:
      return d === 6 || d === 7 ? 'shavuot' : null;
    case TISHREI:
      if (d === 1 || d === 2) return 'roshHashana';
      if (d === 10) return 'yomKippur';
      if (d >= 15 && d <= 21) return 'sukkot';
      return d === 22 || d === 23 ? 'sheminiAtzeret' : null;
    default:
      return null;
  }
}

/** Day of Chanukah (1–8) or null. */
function chanukahDay(hd: HDate): number | null {
  const n = hd.abs() - new HDate(25, KISLEV, hd.getFullYear()).abs() + 1;
  return n >= 1 && n <= 8 ? n : null;
}

function isPurim(hd: HDate): boolean {
  return hd.getDate() === 14 && hd.getMonth() === lastAdar(hd.getFullYear());
}

function isShushanPurim(hd: HDate): boolean {
  return hd.getDate() === 15 && hd.getMonth() === lastAdar(hd.getFullYear());
}

/** Purim Katan (14–15 Adar I in a leap year): Tachanun is omitted (SA OC 697:1). */
function isPurimKatan(hd: HDate): boolean {
  const d = hd.getDate();
  return HDate.isLeapYear(hd.getFullYear()) && hd.getMonth() === ADAR_I && (d === 14 || d === 15);
}

/** 9 Av, or 10 Av when 9 Av falls on Shabbat and the fast is postponed. */
function isTishaBav(hd: HDate): boolean {
  if (hd.getMonth() !== AV) return false;
  return hd.getDate() === 9 ? !isShabbat(hd) : hd.getDate() === 10 && hd.getDay() === 0;
}

/** Which public fast (Aneinu is said) falls on `hd`, with Shabbat postponements/advancements. */
function publicFast(hd: HDate): SiddurFlags['fastDay'] {
  const d = hd.getDate();
  const m = hd.getMonth();
  const sat = isShabbat(hd);
  const sun = hd.getDay() === 0;
  if (m === TISHREI) return (d === 3 && !sat) || (d === 4 && sun) ? 'gedaliah' : null;
  if (m === TEVET) return d === 10 ? 'tevet' : null; // never on Shabbat
  if (m === lastAdar(hd.getFullYear()))
    return (d === 13 && !sat) || (d === 11 && hd.getDay() === 4) ? 'esther' : null;
  if (m === TAMUZ) return (d === 17 && !sat) || (d === 18 && sun) ? 'tammuz' : null;
  return isTishaBav(hd) ? 'av' : null;
}

function isPublicFast(hd: HDate): boolean {
  return publicFast(hd) !== null;
}

function omerDay(hd: HDate): number | null {
  const n = hd.abs() - new HDate(15, NISAN, hd.getFullYear()).abs();
  return n >= 1 && n <= 49 ? n : null;
}

/**
 * Why Tachanun (nefilat apayim and what goes with it) is left out on a day. Each key is a day on
 * which it is not said; the sources are at `dayReasons`.
 */
export type TachanunReasonKey =
  | 'shabbat'
  | 'yomTov'
  | 'roshChodesh'
  | 'cholHamoed'
  | 'chanukah'
  | 'purim'
  | 'purimKatan'
  | 'tishaBav'
  | 'erevRoshHashana'
  | 'erevYomKippur'
  | 'nisan'
  | 'pesachSheni'
  | 'lagBaOmer'
  | 'sivan'
  | 'tuBav'
  | 'tuBishvat'
  | 'tishrei';

/** `today`: the day itself omits it; `tonight`: at Mincha, because of the day beginning tonight. */
export type TachanunReason = { when: 'today' | 'tonight'; reason: TachanunReasonKey };

/**
 * The reasons a day has no Tachanun, the most telling first. The same in both traditions; they
 * differ only at the Mincha before (see `affectsMinchaBefore`). Yom HaAtzmaut and Yom
 * Yerushalayim are not modelled, since communities differ.
 */
function dayReasons(hd: HDate, israel: boolean): TachanunReasonKey[] {
  const d = hd.getDate();
  const m = hd.getMonth();
  const out: TachanunReasonKey[] = [];
  const add = (on: boolean, key: TachanunReasonKey) => {
    if (on) out.push(key);
  };
  add(isShabbat(hd), 'shabbat');
  add(isYomTov(hd, israel), 'yomTov');
  // Rosh Chodesh and Chanukah (SA OC 131:6).
  add(isRoshChodesh(hd), 'roshChodesh');
  add(isCholHamoed(hd, israel), 'cholHamoed');
  add(chanukahDay(hd) !== null, 'chanukah');
  // Purim and Shushan Purim, both days (Rema OC 131:6, MB 131:33; SA OC 693:3).
  add(isPurim(hd) || isShushanPurim(hd), 'purim');
  // 14-15 Adar I in a leap year (SA OC 697:1).
  add(isPurimKatan(hd), 'purimKatan');
  // Tisha B'Av is called a mo'ed (SA OC 559:4, 131:7).
  add(isTishaBav(hd), 'tishaBav');
  // Erev Rosh Hashana, even at Shacharit, though the Selichot before dawn have nefilat apayim
  // (Rema OC 131:6, 581:3). Erev Yom Kippur (SA OC 604:2, Rema 131:6).
  add(m === ELUL && d === 29, 'erevRoshHashana');
  add(m === TISHREI && d === 9, 'erevYomKippur');
  // All of Nisan (SA OC 429:2, Rema 131:7).
  add(m === NISAN, 'nisan');
  // Pesach Sheni (Kaf HaChaim 131:98, citing Knesset HaGedolah; the common Ashkenazi custom too,
  // though some Ashkenazim say it) and Lag BaOmer (Rema OC 131:6, 493:2).
  add(m === IYYAR && d === 14, 'pesachSheni');
  add(m === IYYAR && d === 18, 'lagBaOmer');
  // From Rosh Chodesh Sivan to after Shavuot (Rema OC 131:7; Rema 494:3 has to 8 Sivan). The
  // common custom runs to 12 Sivan, the six days after Shavuot (MB 131:36; Kaf HaChaim 131:107,
  // for Sephardim: to 12 Sivan inclusive).
  add(m === SIVAN && d <= 12, 'sivan');
  // Tu B'Av and Tu BiShvat (SA OC 131:6).
  add(m === AV && d === 15, 'tuBav');
  add(m === SHVAT && d === 15, 'tuBishvat');
  // From Yom Kippur to Sukkot (Rema OC 131:7), and by the common custom to the end of Tishrei
  // (Kaf HaChaim 131:98 for Sephardim, "even in Israel"; many Ashkenazim too, while others say it
  // again after Isru Chag).
  add(m === TISHREI && d >= 11, 'tishrei');
  return out;
}

/**
 * Whether a day without Tachanun also takes it out of the Mincha before. As a rule it does (MB
 * 131:32-35, Tu B'Av and Tu BiShvat included; Kaf HaChaim 131:100-101: every day without nefilat
 * apayim, not at the Mincha before it either). Not before Erev Rosh Hashana or Erev Yom Kippur
 * (MB 131:33; Kaf HaChaim 131:101). Pesach Sheni: Sephardim omit it at the Mincha before, by Kaf
 * HaChaim's rule; Ashkenazim commonly say it then, the day itself being a lighter custom.
 */
function affectsMinchaBefore(key: TachanunReasonKey, tradition: Tradition): boolean {
  if (key === 'erevRoshHashana' || key === 'erevYomKippur') return false;
  if (key === 'pesachSheni') return tradition === 'sephardi';
  return true;
}

function tachanunOmission(
  hd: HDate,
  israel: boolean,
  tradition: Tradition,
  service: Service,
): TachanunReason | null {
  const today = dayReasons(hd, israel)[0];
  if (today) return { when: 'today', reason: today };
  if (service !== 'mincha') return null;
  // The Mincha before Shabbat (SA OC 267:1), Yom Tov, Rosh Chodesh (SA OC 131:6) and the rest,
  // and before Tisha B'Av (SA OC 552:12).
  const tonight = dayReasons(hd.next(), israel).find((k) => affectsMinchaBefore(k, tradition));
  return tonight ? { when: 'tonight', reason: tonight } : null;
}

function tachanun(hd: HDate, israel: boolean, tradition: Tradition, service: Service): boolean {
  if (service !== 'shacharit' && service !== 'mincha') return false;
  return tachanunOmission(hd, israel, tradition, service) === null;
}

/**
 * Why there is no Tachanun at this Shacharit or Mincha; null when it is said, and at Maariv and
 * Birkat Hamazon, which have none.
 */
export function tachanunReason(
  date: Date,
  loc: Loc,
  tradition: Tradition,
  service: Service,
): TachanunReason | null {
  if (service !== 'shacharit' && service !== 'mincha') return null;
  return tachanunOmission(hebrewDayFor(date, loc, service), loc.israel, tradition, service);
}

/**
 * Lamenatze'ach (Psalm 20) at Shacharit. Ashkenazim say it on most days without Tachanun too, and
 * leave it out only on Rosh Chodesh, Chanukah, Purim, Erev Pesach, Erev Yom Kippur and Tisha B'Av
 * (MB 131:35; Rema OC 429:2, 604:2, 559:4, 693:3), 14-15 Adar I (SA OC 697:1) and Chol HaMoed
 * (a day with Musaf, like Rosh Chodesh). Some also leave it out on Isru Chag; not modelled.
 * Sephardim leave it out whenever Tachanun is not said (Kaf HaChaim 131:37, 602:12; the Edot
 * source's own instruction).
 */
function lamenatzeach(hd: HDate, israel: boolean, tradition: Tradition, service: Service): boolean {
  if (service !== 'shacharit') return false;
  if (tradition === 'sephardi') return tachanun(hd, israel, tradition, service);
  const d = hd.getDate();
  const m = hd.getMonth();
  return !(
    isShabbat(hd) ||
    isYomTov(hd, israel) ||
    isRoshChodesh(hd) ||
    isCholHamoed(hd, israel) ||
    chanukahDay(hd) !== null ||
    isPurim(hd) ||
    isShushanPurim(hd) ||
    isPurimKatan(hd) ||
    (m === NISAN && d === 14) ||
    (m === TISHREI && d === 9) ||
    isTishaBav(hd)
  );
}

/**
 * Avinu Malkeinu after the Amidah at Shacharit and Mincha, only when Tachanun is said: the Ten Days
 * of Repentance (Rema OC 602:1) and, for Ashkenazim, public fasts (the Ashkenaz source's own
 * note). Ashkenazim also say it at Shacharit of Erev Yom Kippur on a Friday, since Yom Kippur on
 * Shabbat omits it (Rema OC 604:2). The Edot source has it in the Ten Days only.
 */
function avinuMalkeinu(hd: HDate, israel: boolean, tradition: Tradition, service: Service): boolean {
  if (service !== 'shacharit' && service !== 'mincha') return false;
  const d = hd.getDate();
  const m = hd.getMonth();
  const ashkenazi = tradition === 'ashkenazi';
  if (ashkenazi && service === 'shacharit' && m === TISHREI && d === 9 && hd.getDay() === 5) return true;
  if (!tachanun(hd, israel, tradition, service)) return false;
  return (m === TISHREI && d <= 10) || (ashkenazi && isPublicFast(hd));
}

function hallel(
  hd: HDate,
  israel: boolean,
  tradition: Tradition,
  service: Service,
): SiddurFlags['hallel'] {
  const d = hd.getDate();
  const m = hd.getMonth();
  if (service === 'maariv') {
    // Sephardim say full Hallel in shul at Maariv of the Seder night(s); Nusach Ashkenaz
    // outside Israel does not (many Israeli/Nusach Sefard communities do, not modelled).
    const sederNight = m === NISAN && (d === 15 || (!israel && d === 16));
    return tradition === 'sephardi' && sederNight ? 'full' : null;
  }
  if (service !== 'shacharit') return null;
  if (chanukahDay(hd) !== null) return 'full';
  if (m === NISAN && (d === 15 || (!israel && d === 16))) return 'full';
  if (m === NISAN && d >= 16 && d <= (israel ? 21 : 22)) return 'partial';
  if (m === SIVAN && (d === 6 || (!israel && d === 7))) return 'full';
  if (m === TISHREI && d >= 15 && d <= (israel ? 22 : 23)) return 'full';
  if (isRoshChodesh(hd)) return 'partial';
  return null;
}

/**
 * Diaspora Tal u'Matar starts at Maariv on the 60th day after the (Julian) Tekufat
 * Tishrei: the evening of 4 December, or 5 December when the next civil year is a
 * Julian leap year (1900–2099; the date shifts a day each non-leap Gregorian century).
 * Returns the civil date whose daytime is the first Hebrew day of the request.
 */
function diasporaRequestStart(gYear: number): Date {
  const shift = Math.floor(gYear / 100) - Math.floor(gYear / 400) - 15;
  const evening = 4 + ((gYear + 1) % 4 === 0 ? 1 : 0) + shift;
  return new Date(gYear, 11, evening + 1, 12);
}

function rainRequest(hd: HDate, israel: boolean): SiddurFlags['rainRequest'] {
  const year = hd.getFullYear();
  const end = new HDate(15, NISAN, year).abs(); // said until Mincha of Erev Pesach
  const start = israel
    ? new HDate(7, CHESHVAN, year).abs()
    : new HDate(diasporaRequestStart(new HDate(1, TISHREI, year).greg().getFullYear())).abs();
  const abs = hd.abs();
  return abs >= start && abs < end ? 'tenTalUmatar' : 'tenBeracha';
}

/**
 * Mashiv HaRuach from Musaf of Shemini Atzeret (22 Tishrei) until Musaf of the first day
 * of Pesach (15 Nisan). On those two days, Maariv and Shacharit precede Musaf.
 */
function rainPhrase(
  hd: HDate,
  tradition: Tradition,
  israel: boolean,
  service: Service,
): SiddurFlags['rainPhrase'] {
  const year = hd.getFullYear();
  const afterMusaf = service === 'mincha' || service === 'birkatHamazon';
  const abs = hd.abs();
  const start = new HDate(22, TISHREI, year).abs();
  const end = new HDate(15, NISAN, year).abs();
  const winter =
    (abs > start || (abs === start && afterMusaf)) && (abs < end || (abs === end && !afterMusaf));
  if (winter) return 'mashivHaruach';
  return tradition === 'ashkenazi' && !israel ? null : 'moridHatal';
}

function aneinu(hd: HDate, tradition: Tradition, service: Service): boolean {
  if (!isPublicFast(hd)) return false;
  // Ashkenazi individuals say Aneinu only at Mincha (Rema OC 565:3); Sephardi
  // individuals also say it at Shacharit (Shulchan Aruch there).
  return service === 'mincha' || (service === 'shacharit' && tradition === 'sephardi');
}

function motzaeiShabbat(date: Date, loc: Loc, service: Service): boolean {
  if (service !== 'maariv') return false;
  const weekday = dayIn(date, loc.timeZone).getDay();
  const z = getZmanim(date, loc);
  // Never infer Shabbat's end when the astronomical boundary is unavailable.
  return (
    (weekday === 6 && z.tzeit !== null && date >= z.tzeit) ||
    (weekday === 0 && z.alotHaShachar !== null && date < z.alotHaShachar)
  );
}

function motzaeiYomTov(date: Date, loc: Loc, service: Service): SiddurFlags['motzaeiYomTov'] {
  if (service !== 'maariv') return null;
  const civil = new HDate(dayIn(date, loc.timeZone));
  const z = getZmanim(date, loc);
  // The day that has just ended, as for `motzaeiShabbat`.
  const ended =
    z.tzeit !== null && date >= z.tzeit ? civil : z.alotHaShachar !== null && date < z.alotHaShachar ? civil.prev() : null;
  if (!ended || !isYomTov(ended, loc.israel)) return null;
  const next = ended.next();
  if (isYomTov(next, loc.israel) || isShabbat(next)) return null;
  return ended.getMonth() === TISHREI && ended.getDate() === 10 ? 'yomKippur' : 'yomTov';
}

/** A Yom Tov day on any of the six days from `sunday` (the Hebrew day after Shabbat). */
function yomTovInWeek(sunday: HDate, israel: boolean): boolean {
  for (let k = 0; k < 6; k++) {
    if (isYomTov(new HDate(sunday.abs() + k), israel)) return true;
  }
  return false;
}

/**
 * Whether today counts as a Tachanun day for customs tied to it (e.g. striking the chest at
 * "Selach lanu", not done "whenever Tachanun is not said": Ta'amei HaMinhagim 401:2). Maariv has
 * no Tachanun, so there it is the coming day's, and never on Motza'ei Shabbat.
 */
export function tachanunDay(date: Date, loc: Loc, tradition: Tradition, service: Service): boolean {
  const hd = hebrewDayFor(date, loc, service);
  if (service !== 'maariv') return tachanun(hd, loc.israel, tradition, service);
  return !motzaeiShabbat(date, loc, service) && tachanun(hd, loc.israel, tradition, 'shacharit');
}

export function getSiddurFlags(
  date: Date,
  loc: Loc,
  tradition: Tradition,
  service: Service,
): SiddurFlags {
  const hd = hebrewDayFor(date, loc, service);
  const { israel } = loc;
  const d = hd.getDate();
  const m = hd.getMonth();
  const yomTov = isYomTov(hd, israel);
  const hallelKind = hallel(hd, israel, tradition, service);
  const motzaei = motzaeiShabbat(date, loc, service);
  const yaaleh = isRoshChodesh(hd) || isCholHamoed(hd, israel) || yomTov;
  return {
    yaalehVeyavo: yaaleh,
    yaalehOccasion: yaaleh ? yaalehOccasion(hd) : null,
    alHanissim: chanukahDay(hd) !== null ? 'chanukah' : isPurim(hd) ? 'purim' : null,
    hallel: hallelKind,
    hallelBracha: hallelKind === 'full' || (hallelKind === 'partial' && tradition === 'ashkenazi'),
    tachanun: tachanun(hd, israel, tradition, service),
    lamenatzeach: lamenatzeach(hd, israel, tradition, service),
    avinuMalkeinu: avinuMalkeinu(hd, israel, tradition, service),
    rainPhrase: rainPhrase(hd, tradition, israel, service),
    rainRequest: rainRequest(hd, israel),
    aseretYemeiTeshuva: m === TISHREI && d <= 10,
    aneinu: aneinu(hd, tradition, service),
    motzaeiShabbat: motzaei,
    motzaeiYomTov: motzaeiYomTov(date, loc, service),
    // On Motza'ei Shabbat the service's Hebrew day is already Sunday.
    yomTovThisWeek: motzaei && yomTovInWeek(hd, israel),
    omerDay: omerDay(hd),
    isRestDay: isShabbat(hd) || yomTov,
    roshChodesh: isRoshChodesh(hd),
    cholHamoed: isCholHamoed(hd, israel),
    ledavid: m === ELUL || (m === TISHREI && d <= 21),
    sukkot: m === TISHREI && d >= 15 && d <= 21,
    fastDay: publicFast(hd),
  };
}
