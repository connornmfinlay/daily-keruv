import { Loc } from '../calendar';
import { getSiddurFlags, Service, tachanunDay, Tradition } from '../siddurFlags';

const JERUSALEM: Loc = {
  latitude: 31.778,
  longitude: 35.235,
  timeZone: 'Asia/Jerusalem',
  elevation: 754,
  israel: true,
};

const NEW_YORK: Loc = {
  latitude: 40.7128,
  longitude: -74.006,
  timeZone: 'America/New_York',
  israel: false,
};

// Local times of day, expressed in UTC hours per location (winter/summer offsets both land
// well inside the intended part of the day).
const HOURS: Record<string, Record<'shacharit' | 'mincha' | 'maariv', number>> = {
  'Asia/Jerusalem': { shacharit: 6, mincha: 12, maariv: 18 }, // ~08-09, 14-15, 20-21 local
  'America/New_York': { shacharit: 13, mincha: 19, maariv: 26 }, // ~08-09, 14-15, 21-22 local
};

/** Flags for `service` on civil day `ymd` (Maariv = the evening of that civil day). */
function flags(
  ymd: string,
  service: Service,
  loc: Loc = JERUSALEM,
  tradition: Tradition = 'ashkenazi',
) {
  const kind = service === 'birkatHamazon' ? 'mincha' : service;
  const at = new Date(`${ymd}T00:00:00Z`).getTime() + HOURS[loc.timeZone][kind] * 3600 * 1000;
  return getSiddurFlags(new Date(at), loc, tradition, service);
}

describe('getSiddurFlags', () => {
  it('plain weekday (Tue 23 Cheshvan 5787)', () => {
    expect(flags('2026-11-03', 'shacharit')).toEqual({
      yaalehVeyavo: false,
      yaalehOccasion: null,
      alHanissim: null,
      hallel: null,
      hallelBracha: false,
      tachanun: true,
      lamenatzeach: true,
      avinuMalkeinu: false,
      rainPhrase: 'mashivHaruach',
      rainRequest: 'tenTalUmatar',
      aseretYemeiTeshuva: false,
      aneinu: false,
      omerDay: null,
      isRestDay: false,
      roshChodesh: false,
      cholHamoed: false,
      ledavid: false,
      sukkot: false,
      fastDay: null,
      motzaeiShabbat: false,
      motzaeiYomTov: null,
      yomTovThisWeek: false,
    });
    expect(flags('2026-11-03', 'mincha').tachanun).toBe(true);
    expect(flags('2026-11-03', 'maariv').tachanun).toBe(false);
    expect(flags('2026-11-03', 'shacharit', NEW_YORK).rainRequest).toBe('tenBeracha');
  });

  it('Rosh Chodesh Cheshvan 5787 (Mon 12 Oct 2026)', () => {
    const a = flags('2026-10-12', 'shacharit');
    expect(a).toMatchObject({
      yaalehVeyavo: true,
      yaalehOccasion: 'roshChodesh',
      hallel: 'partial',
      hallelBracha: true,
      tachanun: false,
    });
    // Sephardim say partial Hallel without a bracha.
    expect(flags('2026-10-12', 'shacharit', JERUSALEM, 'sephardi')).toMatchObject({
      hallel: 'partial',
      hallelBracha: false,
    });
    expect(flags('2026-10-12', 'mincha').hallel).toBeNull();
    expect(flags('2026-10-12', 'birkatHamazon').yaalehVeyavo).toBe(true);
    // Maariv on the evening of 1 Cheshvan belongs to 2 Cheshvan.
    expect(flags('2026-10-12', 'maariv').yaalehVeyavo).toBe(false);
  });

  it("names Ya'aleh V'Yavo's occasion on Sukkot and Shemini Atzeret 5787", () => {
    // 17 Tishrei (Mon 28 Sep 2026): Chol HaMoed Sukkot.
    expect(flags('2026-09-28', 'shacharit').yaalehOccasion).toBe('sukkot');
    // 23 Tishrei (Sun 4 Oct 2026): Simchat Torah abroad, an ordinary day in Israel.
    expect(flags('2026-10-04', 'shacharit', NEW_YORK).yaalehOccasion).toBe('sheminiAtzeret');
    expect(flags('2026-10-04', 'shacharit').yaalehOccasion).toBeNull();
  });

  it('Chanukah 5787 (25 Kislev = Sat 5 Dec 2026)', () => {
    expect(flags('2026-12-07', 'shacharit')).toMatchObject({
      alHanissim: 'chanukah',
      hallel: 'full',
      hallelBracha: true,
      tachanun: false,
    });
    // Friday night Maariv opens Shabbat and the first day of Chanukah.
    expect(flags('2026-12-04', 'maariv')).toMatchObject({
      alHanissim: 'chanukah',
      isRestDay: true,
    });
    expect(flags('2026-12-04', 'shacharit').alHanissim).toBeNull();
    expect(flags('2026-12-04', 'shacharit').tachanun).toBe(true);
    expect(flags('2026-12-04', 'mincha').tachanun).toBe(false);
  });

  it('Purim 5786 (Tue 3 Mar 2026) and Taanit Esther the day before', () => {
    expect(flags('2026-03-03', 'shacharit')).toMatchObject({
      alHanissim: 'purim',
      tachanun: false,
      hallel: null,
    });
    const fast = flags('2026-03-02', 'mincha');
    expect(fast).toMatchObject({ aneinu: true, tachanun: false, alHanissim: null });
    expect(flags('2026-03-02', 'shacharit').tachanun).toBe(true);
    expect(flags('2026-03-02', 'maariv').alHanissim).toBe('purim');
    expect(flags('2026-03-02', 'shacharit').fastDay).toBe('esther');
    expect(flags('2026-03-03', 'shacharit').fastDay).toBeNull();
  });

  it('Chol HaMoed Pesach 5786 (18 Nisan = Sun 5 Apr 2026)', () => {
    expect(flags('2026-04-05', 'shacharit')).toMatchObject({
      yaalehVeyavo: true,
      yaalehOccasion: 'pesach',
      hallel: 'partial',
      tachanun: false,
      isRestDay: false,
      rainPhrase: 'moridHatal',
      rainRequest: 'tenBeracha',
    });
    expect(flags('2026-04-05', 'shacharit', NEW_YORK).rainPhrase).toBeNull();
    expect(flags('2026-04-05', 'shacharit', NEW_YORK, 'sephardi').rainPhrase).toBe('moridHatal');
    // 16 Nisan (Fri 3 Apr): Chol HaMoed in Israel, second day Yom Tov in the diaspora.
    expect(flags('2026-04-03', 'shacharit')).toMatchObject({ hallel: 'partial', isRestDay: false });
    expect(flags('2026-04-03', 'shacharit', NEW_YORK)).toMatchObject({
      hallel: 'full',
      isRestDay: true,
    });
  });

  it('switches Mashiv HaRuach to Tal at Musaf of the first day of Pesach (Thu 2 Apr 2026)', () => {
    expect(flags('2026-04-01', 'maariv').rainPhrase).toBe('mashivHaruach');
    expect(flags('2026-04-02', 'shacharit').rainPhrase).toBe('mashivHaruach');
    expect(flags('2026-04-02', 'mincha').rainPhrase).toBe('moridHatal');
    expect(flags('2026-04-01', 'maariv', JERUSALEM, 'sephardi').hallel).toBe('full');
    expect(flags('2026-04-01', 'maariv').hallel).toBeNull();
  });

  it('Omer day 33, Lag BaOmer 5786 (18 Iyar = Tue 5 May 2026)', () => {
    expect(flags('2026-05-05', 'shacharit')).toMatchObject({ omerDay: 33, tachanun: false });
    expect(flags('2026-05-04', 'shacharit')).toMatchObject({ omerDay: 32, tachanun: true });
    expect(flags('2026-05-04', 'mincha').tachanun).toBe(false);
    expect(flags('2026-05-04', 'maariv').omerDay).toBe(33);
  });

  it("Asara B'Tevet 5787 (Sun 20 Dec 2026)", () => {
    expect(flags('2026-12-20', 'mincha')).toMatchObject({ aneinu: true, tachanun: true });
    expect(flags('2026-12-20', 'shacharit').aneinu).toBe(false);
    expect(flags('2026-12-20', 'shacharit', JERUSALEM, 'sephardi').aneinu).toBe(true);
    expect(flags('2026-12-20', 'maariv').aneinu).toBe(false);
    expect(flags('2026-12-21', 'mincha').aneinu).toBe(false);
    expect(flags('2026-12-20', 'shacharit').fastDay).toBe('tevet');
    expect(flags('2026-09-14', 'shacharit').fastDay).toBe('gedaliah'); // 3 Tishrei 5787
    expect(flags('2026-12-21', 'shacharit').fastDay).toBeNull();
  });

  it('Aseret Yemei Teshuva 5787 (5 Tishrei = Wed 16 Sep 2026; Yom Kippur Mon 21 Sep)', () => {
    expect(flags('2026-09-16', 'shacharit')).toMatchObject({
      aseretYemeiTeshuva: true,
      tachanun: true,
    });
    expect(flags('2026-09-21', 'mincha')).toMatchObject({
      aseretYemeiTeshuva: true,
      isRestDay: true,
    });
    expect(flags('2026-09-21', 'maariv').aseretYemeiTeshuva).toBe(false);
    expect(flags('2026-09-24', 'shacharit').tachanun).toBe(false);
  });

  it("Israel: Tal u'Matar from Maariv of 7 Cheshvan 5786 (Wed 29 Oct 2025)", () => {
    expect(flags('2025-10-28', 'mincha').rainRequest).toBe('tenBeracha');
    expect(flags('2025-10-28', 'maariv').rainRequest).toBe('tenTalUmatar');
    expect(flags('2025-10-29', 'shacharit').rainRequest).toBe('tenTalUmatar');
    expect(flags('2025-10-29', 'shacharit', NEW_YORK).rainRequest).toBe('tenBeracha');
  });

  it("diaspora: Tal u'Matar from Maariv of 4 Dec, or 5 Dec before a civil leap year", () => {
    expect(flags('2025-12-04', 'mincha', NEW_YORK).rainRequest).toBe('tenBeracha');
    expect(flags('2025-12-04', 'maariv', NEW_YORK).rainRequest).toBe('tenTalUmatar');
    expect(flags('2027-12-04', 'maariv', NEW_YORK).rainRequest).toBe('tenBeracha');
    expect(flags('2027-12-05', 'maariv', NEW_YORK).rainRequest).toBe('tenTalUmatar');
  });

  it("stops Tal u'Matar after Mincha of Erev Pesach (Wed 1 Apr 2026)", () => {
    expect(flags('2026-04-01', 'mincha').rainRequest).toBe('tenTalUmatar');
    expect(flags('2026-04-01', 'mincha', NEW_YORK).rainRequest).toBe('tenTalUmatar');
    expect(flags('2026-04-02', 'mincha').rainRequest).toBe('tenBeracha');
  });

  it('Maariv said after midnight still belongs to that night', () => {
    // 01:00 Jerusalem on Tue 5 May 2026 is the night of 18 Iyar.
    const late = getSiddurFlags(new Date('2026-05-04T22:00:00Z'), JERUSALEM, 'ashkenazi', 'maariv');
    expect(late.omerDay).toBe(33);
  });
  it('Rosh Chodesh Cheshvan 5787 (30 Tishrei = Sun 11 Oct, 1 Cheshvan = Mon 12 Oct 2026)', () => {
    expect(flags('2026-10-11', 'shacharit').roshChodesh).toBe(true);
    expect(flags('2026-10-12', 'shacharit').roshChodesh).toBe(true);
    expect(flags('2026-10-13', 'shacharit').roshChodesh).toBe(false);
    // 1 Tishrei is Rosh Hashana, not Rosh Chodesh.
    expect(flags('2026-09-12', 'shacharit').roshChodesh).toBe(false);
  });

  it('Chol HaMoed differs in Israel and the diaspora', () => {
    expect(flags('2026-04-05', 'shacharit').cholHamoed).toBe(true);
    expect(flags('2026-04-03', 'shacharit').cholHamoed).toBe(true);
    expect(flags('2026-04-03', 'shacharit', NEW_YORK).cholHamoed).toBe(false);
    expect(flags('2026-09-28', 'shacharit', NEW_YORK).cholHamoed).toBe(true); // 17 Tishrei
    expect(flags('2026-04-02', 'shacharit').cholHamoed).toBe(false); // 15 Nisan
  });

  it('LeDavid (Psalm 27) from 1 Elul to Hoshana Rabba inclusive', () => {
    expect(flags('2026-08-13', 'shacharit').ledavid).toBe(false); // 30 Av
    expect(flags('2026-08-14', 'shacharit').ledavid).toBe(true); // 1 Elul
    expect(flags('2026-09-16', 'shacharit').ledavid).toBe(true);
    expect(flags('2026-10-02', 'shacharit').ledavid).toBe(true); // 21 Tishrei
    expect(flags('2026-10-04', 'shacharit').ledavid).toBe(false); // 23 Tishrei
  });
});

describe("yomTovThisWeek (Motza'ei Shabbat before a weekday Yom Tov, Rema OC 295:1)", () => {
  it.each([
    ['2027-04-17', true, true], // Pesach 5787 starts Thu 22 Apr
    ['2027-06-05', true, true], // Shavuot 5787 on Fri 11 Jun
    ['2026-11-07', false, false], // ordinary week
    ['2029-03-24', false, false], // Pesach 5789 starts on Shabbat: not in Sun-Fri
    ['2026-09-12', true, true], // 2 Tishrei 5787 on Sunday
    ['2026-09-26', false, true], // 16 Tishrei: Yom Tov in the diaspora only
    ['2026-10-03', false, true], // 23 Tishrei (Simchat Torah) in the diaspora only
  ])('%s: Israel %s, diaspora %s', (ymd, israel, diaspora) => {
    expect(flags(ymd, 'maariv', JERUSALEM).yomTovThisWeek).toBe(israel);
    expect(flags(ymd, 'maariv', NEW_YORK).yomTovThisWeek).toBe(diaspora);
  });

  it("is false outside Motza'ei Shabbat", () => {
    expect(flags('2027-04-18', 'maariv').yomTovThisWeek).toBe(false); // Sunday night
    expect(flags('2027-04-17', 'mincha').yomTovThisWeek).toBe(false);
  });

  it('sukkot is true on 15 to 21 Tishrei only', () => {
    expect(flags('2026-09-26', 'shacharit').sukkot).toBe(true); // 15 Tishrei 5787
    expect(flags('2026-10-02', 'shacharit').sukkot).toBe(true); // 21, Hoshana Rabba
    expect(flags('2026-10-03', 'shacharit').sukkot).toBe(false); // 22, Shemini Atzeret
    expect(flags('2026-10-11', 'shacharit').sukkot).toBe(false); // Rosh Chodesh
  });
});

describe('tachanunDay', () => {
  /** `tachanunDay` for `service` on civil day `ymd` in Jerusalem (Maariv = that evening). */
  const day = (ymd: string, service: Service) => {
    const at = new Date(`${ymd}T00:00:00Z`).getTime() + HOURS[JERUSALEM.timeZone][service as 'shacharit'] * 3600 * 1000;
    return tachanunDay(new Date(at), JERUSALEM, 'ashkenazi', service);
  };

  it('follows Tachanun by day, and at Maariv the coming day, never on Motza\'ei Shabbat', () => {
    // An ordinary Tuesday (23 Cheshvan 5787).
    expect(['shacharit', 'mincha', 'maariv'].map((s) => day('2026-11-03', s as Service))).toEqual([true, true, true]);
    // Motza'ei Shabbat, then Sunday morning.
    expect(day('2026-11-07', 'maariv')).toBe(false);
    expect(day('2026-11-08', 'shacharit')).toBe(true);
    // Before Rosh Chodesh Kislev (30 Cheshvan and 1 Kislev): Mincha and the evening go without.
    expect(day('2026-11-09', 'mincha')).toBe(false);
    expect(day('2026-11-09', 'maariv')).toBe(false);
    expect(day('2026-11-10', 'shacharit')).toBe(false);
    // The evening of 1 Kislev, going into 2 Kislev.
    expect(day('2026-11-11', 'maariv')).toBe(true);
  });
});

describe('motzaeiYomTov', () => {
  it('is set at Maariv after a Yom Tov ends into a weekday or Chol HaMoed, not into Yom Tov or Shabbat', () => {
    // Yom Kippur 5787: Monday 21 Sep 2026.
    expect(flags('2026-09-21', 'maariv').motzaeiYomTov).toBe('yomKippur');
    expect(flags('2026-09-21', 'mincha').motzaeiYomTov).toBeNull();
    // Rosh Hashana 5787 (Sat-Sun 12-13 Sep): its first night leads into the second day.
    expect(flags('2026-09-12', 'maariv').motzaeiYomTov).toBeNull();
    expect(flags('2026-09-13', 'maariv').motzaeiYomTov).toBe('yomTov');
    // Sukkot's first day in Israel (Sat 26 Sep 2026) ends into Chol HaMoed, and is also Motza'ei Shabbat.
    expect(flags('2026-09-26', 'maariv')).toMatchObject({ motzaeiYomTov: 'yomTov', motzaeiShabbat: true });
    // Outside Israel the first day leads into the second.
    expect(flags('2026-09-26', 'maariv', NEW_YORK).motzaeiYomTov).toBeNull();
    expect(flags('2026-09-27', 'maariv', NEW_YORK).motzaeiYomTov).toBe('yomTov');
    // An ordinary weekday.
    expect(flags('2026-11-03', 'maariv').motzaeiYomTov).toBeNull();
  });
});
