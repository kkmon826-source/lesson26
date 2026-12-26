const HK_HOLIDAYS = new Set([
  "2026-01-01",
  "2026-02-17",
  "2026-02-18",
  "2026-02-19",
  "2026-04-03",
  "2026-04-06",
  "2026-04-07",
  "2026-05-01",
  "2026-05-25",
  "2026-06-19",
  "2026-07-01",
  "2026-10-01",
  "2026-10-19",
  "2026-12-25",
  "2026-12-26",
  "2027-01-01",
  "2027-02-06",
  "2027-02-08",
  "2027-02-09",
  "2027-03-26",
  "2027-03-27",
  "2027-03-29",
  "2027-04-05",
  "2027-05-01",
  "2027-05-13",
  "2027-06-09",
  "2027-07-01",
  "2027-10-01",
  "2027-10-08",
  "2027-12-25",
  "2027-12-27",
]);

export function isoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function parseIsoDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function addDays(value: string, days: number) {
  const date = parseIsoDate(value);
  date.setUTCDate(date.getUTCDate() + days);
  return isoDate(date);
}

export function addMonths(value: string, months: number) {
  const date = parseIsoDate(value);
  date.setUTCMonth(date.getUTCMonth() + months);
  return isoDate(date);
}

export function lastDayOfMonth(year: number, month: number) {
  return isoDate(new Date(Date.UTC(year, month, 0)));
}

export function isWeekendOrHoliday(value: string) {
  const date = parseIsoDate(value);
  const day = date.getUTCDay();
  return day === 0 || day === 6 || HK_HOLIDAYS.has(value);
}

export function nextWorkingDay(value: string, options?: { saturdayCounts?: boolean }) {
  let current = value;
  while (true) {
    const date = parseIsoDate(current);
    const day = date.getUTCDay();
    const saturdayBlocked = options?.saturdayCounts ? false : day === 6;
    if (day !== 0 && !saturdayBlocked && !HK_HOLIDAYS.has(current)) {
      return current;
    }
    current = addDays(current, 1);
  }
}

export function firstWorkingDayOfApril(year: number) {
  return nextWorkingDay(`${year}-04-01`);
}

export function monthRange(year: number, month: number) {
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  return { start, end: lastDayOfMonth(year, month) };
}

export function fiscalYearRange(asOf: string, yearEndMonth: number, yearEndDay: number) {
  const date = parseIsoDate(asOf);
  const year = date.getUTCFullYear();
  const endThisYear = `${year}-${String(yearEndMonth).padStart(2, "0")}-${String(yearEndDay).padStart(2, "0")}`;
  const end = asOf <= endThisYear ? endThisYear : `${year + 1}-${String(yearEndMonth).padStart(2, "0")}-${String(yearEndDay).padStart(2, "0")}`;
  const endDate = parseIsoDate(end);
  const startDate = new Date(endDate);
  startDate.setUTCFullYear(startDate.getUTCFullYear() - 1);
  startDate.setUTCDate(startDate.getUTCDate() + 1);
  return { start: isoDate(startDate), end };
}
