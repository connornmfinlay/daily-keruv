import { getZmanim, Loc } from "../calendar";
import {
  getRestWindows,
  isInRestWindow,
  nextRestWindow,
  RestOpts,
  upcomingShabbat,
} from "../shabbat";

const JERUSALEM: Loc = {
  latitude: 31.778,
  longitude: 35.235,
  timeZone: "Asia/Jerusalem",
  elevation: 754,
  israel: true,
  name: "Jerusalem",
};

const NEW_YORK: Loc = {
  latitude: 40.7128,
  longitude: -74.006,
  timeZone: "America/New_York",
  israel: false,
  name: "New York",
};

const NY_IN_ISRAEL_MODE: Loc = { ...NEW_YORK, israel: true };

const OPTS: RestOpts = { candleLightingMinutes: 18, havdalahMinutes: 0 };
const MIN = 60 * 1000;

function sunset(isoNoonUtc: string, loc: Loc): Date {
  return getZmanim(new Date(isoNoonUtc), loc).sunset!;
}
function tzeit(isoNoonUtc: string, loc: Loc): Date {
  return getZmanim(new Date(isoNoonUtc), loc).tzeit!;
}

describe("normal Shabbat", () => {
  // Friday 16 Oct 2026, 20:00 IDT.
  const fridayNight = new Date("2026-10-16T17:00:00Z");
  const w = isInRestWindow(fridayNight, JERUSALEM, OPTS);

  it("is in effect on Friday night", () => {
    expect(w).not.toBeNull();
    expect(w!.kind).toBe("shabbat");
    expect(w!.id).toBe("2026-10-16-shabbat");
  });

  it("starts at sunset minus candle lighting minutes and ends at tzeit on Saturday", () => {
    const fri = sunset("2026-10-16T12:00:00Z", JERUSALEM);
    expect(w!.start.getTime()).toBe(fri.getTime() - 18 * MIN);
    expect(w!.end.getTime()).toBe(
      tzeit("2026-10-17T12:00:00Z", JERUSALEM).getTime(),
    );
    // Sanity: candle lighting in the late afternoon IDT, havdalah in the evening IDT.
    expect(w!.start.getUTCHours()).toBeGreaterThanOrEqual(13);
    expect(w!.start.getUTCHours()).toBeLessThanOrEqual(15);
    expect(w!.end.getTime() - w!.start.getTime()).toBeGreaterThan(
      24 * 60 * MIN,
    );
    expect(w!.end.getTime() - w!.start.getTime()).toBeLessThan(26 * 60 * MIN);
  });

  it("uses havdalahMinutes after sunset when given", () => {
    const w72 = isInRestWindow(fridayNight, JERUSALEM, {
      candleLightingMinutes: 40,
      havdalahMinutes: 72,
    });
    const sat = sunset("2026-10-17T12:00:00Z", JERUSALEM);
    expect(w72!.end.getTime()).toBe(sat.getTime() + 72 * MIN);
    expect(w72!.start.getTime()).toBe(
      sunset("2026-10-16T12:00:00Z", JERUSALEM).getTime() - 40 * MIN,
    );
  });

  it("is not in effect before candle lighting or after havdalah", () => {
    expect(
      isInRestWindow(new Date(w!.start.getTime() - MIN), JERUSALEM, OPTS),
    ).toBeNull();
    expect(isInRestWindow(w!.start, JERUSALEM, OPTS)?.id).toBe(w!.id);
    expect(isInRestWindow(w!.end, JERUSALEM, OPTS)).toBeNull();
  });
});

describe("weekday", () => {
  it("returns null on a Wednesday midday", () => {
    expect(
      isInRestWindow(new Date("2026-10-14T09:00:00Z"), JERUSALEM, OPTS),
    ).toBeNull();
  });

  it("returns null on Chol HaMoed", () => {
    // Tuesday 29 Sep 2026 = 18 Tishrei 5787 (Sukkot, Chol HaMoed).
    expect(
      isInRestWindow(new Date("2026-09-29T09:00:00Z"), JERUSALEM, OPTS),
    ).toBeNull();
  });

  it("nextRestWindow from Wednesday is the coming Shabbat", () => {
    const next = nextRestWindow(
      new Date("2026-10-14T09:00:00Z"),
      JERUSALEM,
      OPTS,
    );
    expect(next.id).toBe("2026-10-16-shabbat");
  });

  it("nextRestWindow during Shabbat skips to the following one", () => {
    const next = nextRestWindow(
      new Date("2026-10-16T17:00:00Z"),
      JERUSALEM,
      OPTS,
    );
    expect(next.id).toBe("2026-10-23-shabbat");
  });
});

describe("Rosh Hashana 5787 in Jerusalem (Sat 12 + Sun 13 Sep 2026)", () => {
  const windows = getRestWindows(
    new Date("2026-09-10T00:00:00Z"),
    new Date("2026-09-15T00:00:00Z"),
    JERUSALEM,
    OPTS,
  );

  it("is one merged window from Friday candle lighting to Sunday night", () => {
    expect(windows).toHaveLength(1);
    const [w] = windows;
    expect(w.kind).toBe("both");
    expect(w.id).toBe("2026-09-11-both");
    expect(w.start.getTime()).toBe(
      sunset("2026-09-11T12:00:00Z", JERUSALEM).getTime() - 18 * MIN,
    );
    expect(w.end.getTime()).toBe(
      tzeit("2026-09-13T12:00:00Z", JERUSALEM).getTime(),
    );
  });

  it("covers Saturday night between the two days", () => {
    expect(
      isInRestWindow(new Date("2026-09-12T19:00:00Z"), JERUSALEM, OPTS)?.id,
    ).toBe("2026-09-11-both");
  });
});

describe("Pesach first days, diaspora vs Israel (Tue 11 Apr 2028)", () => {
  const from = new Date("2028-04-09T12:00:00Z");
  const to = new Date("2028-04-14T12:00:00Z");

  it("is a 2-day window in New York", () => {
    const [w, ...rest] = getRestWindows(from, to, NEW_YORK, OPTS);
    expect(rest).toHaveLength(0);
    expect(w.kind).toBe("yomtov");
    expect(w.id).toBe("2028-04-10-yomtov");
    expect(w.start.getTime()).toBe(
      sunset("2028-04-10T12:00:00Z", NEW_YORK).getTime() - 18 * MIN,
    );
    expect(w.end.getTime()).toBe(
      tzeit("2028-04-12T12:00:00Z", NEW_YORK).getTime(),
    );
  });

  it("is a 1-day window with israel: true", () => {
    const [w, ...rest] = getRestWindows(from, to, NY_IN_ISRAEL_MODE, OPTS);
    expect(rest).toHaveLength(0);
    expect(w.id).toBe("2028-04-10-yomtov");
    expect(w.end.getTime()).toBe(
      tzeit("2028-04-11T12:00:00Z", NEW_YORK).getTime(),
    );
  });
});

describe("Yom Tov adjoining Shabbat (Pesach 5787: Thu 22 - Sat 24 Apr 2027)", () => {
  const from = new Date("2027-04-20T12:00:00Z");
  const to = new Date("2027-04-26T12:00:00Z");

  it("merges 2-day diaspora Yom Tov and Shabbat into one window", () => {
    const windows = getRestWindows(from, to, NEW_YORK, OPTS);
    expect(windows.map((w) => w.id)).toEqual(["2027-04-21-both"]);
    expect(windows[0].end.getTime()).toBe(
      tzeit("2027-04-24T12:00:00Z", NEW_YORK).getTime(),
    );
  });

  it("keeps Yom Tov and Shabbat separate in Israel, where Friday is Chol HaMoed", () => {
    const windows = getRestWindows(from, to, NY_IN_ISRAEL_MODE, OPTS);
    expect(windows.map((w) => w.id)).toEqual([
      "2027-04-21-yomtov",
      "2027-04-23-shabbat",
    ]);
  });
});

describe("upcomingShabbat", () => {
  it("from a weekday is the coming Shabbat", () => {
    const w = upcomingShabbat(new Date("2026-10-14T09:00:00Z"), JERUSALEM, OPTS);
    expect(w.id).toBe("2026-10-16-shabbat");
  });

  it("is the window in effect during Shabbat", () => {
    const w = upcomingShabbat(new Date("2026-10-17T09:00:00Z"), JERUSALEM, OPTS);
    expect(w.id).toBe("2026-10-16-shabbat");
  });

  it("skips a Yom Tov-only window to reach Shabbat", () => {
    const from = new Date("2027-04-20T12:00:00Z");
    expect(nextRestWindow(from, NY_IN_ISRAEL_MODE, OPTS).id).toBe("2027-04-21-yomtov");
    expect(upcomingShabbat(from, NY_IN_ISRAEL_MODE, OPTS).id).toBe("2027-04-23-shabbat");
  });

  it("keeps a Yom Tov merged with Shabbat whole", () => {
    const w = upcomingShabbat(new Date("2026-09-27T05:00:00Z"), JERUSALEM, OPTS);
    expect(w.id).toBe("2026-10-02-both");
  });
});

describe("far-east time zones", () => {
  const AUCKLAND: Loc = { latitude: -36.85, longitude: 174.76, timeZone: "Pacific/Auckland", israel: false };
  const KIRITIMATI: Loc = { latitude: 1.87, longitude: -157.4, timeZone: "Pacific/Kiritimati", israel: false };
  const dayName = (d: Date, tz: string) =>
    new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "long" }).format(d);

  it.each([AUCKLAND, KIRITIMATI])("$timeZone: candle lighting on local Friday, havdalah on local Saturday", (loc) => {
    const ws = getRestWindows(new Date("2026-10-12T00:00:00Z"), new Date("2026-10-22T00:00:00Z"), loc, OPTS);
    const w = ws.find((x) => x.kind === "shabbat")!;
    expect(dayName(w.start, loc.timeZone)).toBe("Friday");
    expect(dayName(new Date(w.end.getTime() - MIN), loc.timeZone)).toBe("Saturday");
    expect(w.id).toBe("2026-10-16-shabbat");
  });
});
