// No JS Date because Temporal isn't supported piss off Date
export type CalendarDateTime = {
  day: number;
  month: number;
  year: number;
  startHour: number;
  endHour: number;
};

export type WeekDateTime = {
  week: YearWeek;
  startHour: number;
  endHour: number;
  weekDay: number;
};

export type CalendarDate = {
  year: number;
  month: number;
  day: number;
};

export type YearWeek = {
  week: number;
  year: number;
};

export function compareDates(a: CalendarDate, b: CalendarDate): number {
  const yearCmp = a.year - b.year;
  if (yearCmp !== 0) return yearCmp;
  const monthCmp = a.month - b.month;
  if (monthCmp !== 0) return monthCmp;
  return a.day - b.day;
}

export function dateTimeEq(a: CalendarDateTime, b: CalendarDateTime): boolean {
  return compareDates(a, b) === 0 && a.startHour === b.startHour && a.endHour === b.endHour;
}

export function getWeek(date: CalendarDate): YearWeek {
  const d = new Date(Date.UTC(date.year, date.month - 1, date.day));
  // Set to nearest Thursday: current date + 4 - current day number
  // Make Sunday's day number 7
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  // Get first day of year
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  // Calculate full weeks to nearest Thursday
  return { week: Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7), year: d.getUTCFullYear() };
}

export function getWeekOffset(date: CalendarDate): number {
  const d = new Date(Date.UTC(date.year, date.month - 1, date.day));
  return d.getUTCDay() || 7;
}

export function toWeekDateTime(dateTime: CalendarDateTime): WeekDateTime {
  return {
    week: getWeek(dateTime),
    weekDay: getWeekOffset(dateTime),
    startHour: dateTime.startHour,
    endHour: dateTime.endHour,
  };
}

/**
 * This is to be used as a key in objects or maps, so it just needs to be unique.
 */
export function dateTimeHash(dateTime: CalendarDateTime): number {
  return dateTime.year * 1000000 + dateTime.month * 10000 + dateTime.day * 100 + dateTime.startHour;
}

/**
 * This is to be used as a key in objects or maps, so it just needs to be unique.
 */
export function yearWeekHash(weekDate: YearWeek): number {
  // we are well below the max safe integer limit
  return weekDate.year * 100 + weekDate.week;
}

export function yearWeekEq(a: YearWeek, b: YearWeek): boolean {
  return a.year === b.year && a.week === b.week;
}

export function toCalendarDate(yearWeek: YearWeek, weekDay: number): CalendarDate {
  // Jan 4 is always in ISO week 1; Jan 1 may belong to the previous ISO year.
  const d = new Date(Date.UTC(yearWeek.year, 0, 4));
  const dayOffset = (yearWeek.week - 1) * 7 + (weekDay - (d.getUTCDay() || 7));
  d.setUTCDate(d.getUTCDate() + dayOffset);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
  };
}

export function* weekIter(start: CalendarDate, end: CalendarDate): Generator<YearWeek> {
  const startDate = new Date(Date.UTC(start.year, start.month - 1, start.day));
  const endDate = new Date(Date.UTC(end.year, end.month - 1, end.day));
  const endWeek = getWeek(end);

  for (const week of _weekIter(startDate, endDate, endWeek)) {
    yield week;
  }
}

export function* yearWeekIter(start: YearWeek, end: YearWeek): Generator<YearWeek> {
  const startDate = toCalendarDate(start, 1);
  const startDateObj = new Date(Date.UTC(startDate.year, startDate.month - 1, startDate.day));
  const endDate = toCalendarDate(end, 1);
  const endDateObj = new Date(Date.UTC(endDate.year, endDate.month - 1, endDate.day));
  for (const week of _weekIter(startDateObj, endDateObj, end)) {
    yield week;
  }
}

function* _weekIter(start: Date, end: Date, endWeek: YearWeek): Generator<YearWeek> {
  while (true) {
    const currentWeek = getWeek({
      year: start.getUTCFullYear(),
      month: start.getUTCMonth() + 1,
      day: start.getUTCDate(),
    });
    if (start < end || yearWeekEq(currentWeek, endWeek)) {
      yield currentWeek;
    }
    if (yearWeekEq(currentWeek, endWeek)) {
      break;
    }
    start.setUTCDate(start.getUTCDate() + 7);
  }
}