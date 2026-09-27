// Civil-day and clock helpers in a given IANA time zone. Pure, no React.

function parts(date: Date, timeZone: string | undefined, opts: Intl.DateTimeFormatOptions) {
  const list = new Intl.DateTimeFormat('en-US', { timeZone, ...opts }).formatToParts(date);
  return (type: Intl.DateTimeFormatPartTypes) => Number(list.find((p) => p.type === type)?.value);
}

/** 'YYYY-MM-DD' of the civil day containing `date` in `timeZone` (device zone when omitted). */
export function civilDay(date: Date, timeZone?: string): string {
  const get = parts(date, timeZone, { year: 'numeric', month: 'numeric', day: 'numeric' });
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${get('year')}-${pad(get('month'))}-${pad(get('day'))}`;
}

/** Hour 0-23 of `date` in `timeZone` (device zone when omitted). */
export function hourIn(date: Date, timeZone?: string): number {
  return parts(date, timeZone, { hour: 'numeric', hourCycle: 'h23' })('hour');
}

/** Device-local noon of a 'YYYY-MM-DD' day, for APIs that read the local calendar day of a Date. */
export function localNoon(day: string): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

/** Short clock time, e.g. "6:42 AM" or "06:42", in the location's time zone. */
export function formatTime(date: Date, timeZone: string, lang: 'en' | 'he'): string {
  return new Intl.DateTimeFormat(lang === 'he' ? 'he-IL' : 'en-US', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

/** Short weekday and clock time, e.g. "Fri 6:12 PM", in the location's time zone. */
export function formatDayTime(date: Date, timeZone: string, lang: 'en' | 'he'): string {
  return new Intl.DateTimeFormat(lang === 'he' ? 'he-IL' : 'en-US', {
    timeZone,
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}
