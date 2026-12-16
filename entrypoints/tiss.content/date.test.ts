import { describe, expect, it } from "vitest";
import {
    dateTimeEq,
    compareDates,
    getWeek,
    getWeekOffset,
    toCalendarDate,
    toWeekDateTime,
    weekIter,
    yearWeekIter,
    type CalendarDate,
    type CalendarDateTime,
} from "./date";

const date = (year: number, month: number, day: number): CalendarDate => ({ year, month, day });

describe("compareDates", () => {
    it("orders by year, then month, then day", () => {
        expect(compareDates(date(2025, 3, 10), date(2025, 3, 10))).toBe(0);
        expect(compareDates(date(2024, 12, 31), date(2025, 1, 1))).toBeLessThan(0);
        expect(compareDates(date(2025, 2, 28), date(2025, 3, 1))).toBeLessThan(0);
        expect(compareDates(date(2025, 3, 2), date(2025, 3, 1))).toBeGreaterThan(0);
    });
});

describe("areDateTimesEqual", () => {
    const base: CalendarDateTime = { year: 2025, month: 3, day: 10, startHour: 10, endHour: 12 };

    it("compares date and time", () => {
        expect(dateTimeEq(base, { ...base })).toBe(true);
        expect(dateTimeEq(base, { ...base, day: 11 })).toBe(false);
        expect(dateTimeEq(base, { ...base, startHour: 9 })).toBe(false);
        expect(dateTimeEq(base, { ...base, endHour: 13 })).toBe(false);
    });
});

describe("getWeek (ISO 8601)", () => {
    it.each([
        [2025, 1, 1, 1, 2025],
        [2025, 3, 10, 11, 2025],
        [2025, 12, 28, 52, 2025],
        [2025, 12, 29, 1, 2026], // Monday belongs to ISO week 1 of 2026
        [2024, 12, 30, 1, 2025], // Monday belongs to ISO week 1 of 2025
        [2024, 2, 29, 9, 2024],
        [2023, 1, 1, 52, 2022], // Sunday belongs to ISO week 52 of 2022
    ])("%i-%i-%i is ISO week %i of %i", (year, month, day, week, weekYear) => {
        expect(getWeek(date(year, month, day))).toEqual({ week, year: weekYear });
    });
});

describe("getWeekOffset", () => {
    it("uses 1 for Monday and 7 for Sunday", () => {
        expect(getWeekOffset(date(2025, 3, 3))).toBe(1); // Monday
        expect(getWeekOffset(date(2025, 3, 7))).toBe(5); // Friday
        expect(getWeekOffset(date(2025, 3, 9))).toBe(7); // Sunday
    });
});

describe("toWeekDateTime", () => {
    it("keeps hours and maps the date to week and weekday", () => {
        expect(toWeekDateTime({ year: 2025, month: 3, day: 10, startHour: 10.5, endHour: 12 })).toEqual({
            week: { week: 11, year: 2025 },
            weekDay: 1,
            startHour: 10.5,
            endHour: 12,
        });
    });
});

describe("weekIter", () => {
    const isoWeeks = (start: CalendarDate, end: CalendarDate) => [...weekIter(start, end)];
    const yw = (week: number, year: number) => ({ week, year });

    it("yields every week in the range, inclusive", () => {
        expect(isoWeeks(date(2025, 3, 3), date(2025, 3, 12))).toEqual([yw(10, 2025), yw(11, 2025)]);
        expect(isoWeeks(date(2025, 3, 3), date(2025, 3, 3))).toEqual([yw(10, 2025)]);
    });

    it("yields exactly one week when start and end are in the same week", () => {
        expect(isoWeeks(date(2025, 3, 3), date(2025, 3, 9))).toEqual([yw(10, 2025)]);
    });

    it("crosses the year boundary", () => {
        expect(isoWeeks(date(2024, 12, 16), date(2025, 1, 13))).toEqual([yw(51, 2024), yw(52, 2024), yw(1, 2025), yw(2, 2025), yw(3, 2025)]);
    });

    it("starts at the start week even when the start date is mid-week", () => {
        expect(isoWeeks(date(2025, 3, 5), date(2025, 3, 17))).toEqual([yw(10, 2025), yw(11, 2025), yw(12, 2025)]);
    });
});

describe("toCalendarDate / yearWeekIter", () => {
    // 2022, 2023 and 2027 start on Fri/Sat/Sun: Jan 1 belongs to the previous ISO year.
    it.each([
        [{ year: 2022, week: 1 }, { year: 2022, month: 1, day: 3 }],
        [{ year: 2022, week: 2 }, { year: 2022, month: 1, day: 10 }],
        [{ year: 2023, week: 1 }, { year: 2023, month: 1, day: 2 }],
        [{ year: 2025, week: 1 }, { year: 2024, month: 12, day: 30 }],
        [{ year: 2027, week: 1 }, { year: 2027, month: 1, day: 4 }],
    ])("Monday of %j is %j", (yearWeek, expected) => {
        expect(toCalendarDate(yearWeek, 1)).toEqual(expected);
    });

    it("round-trips through getWeek for every weekday", () => {
        for (const yearWeek of [{ year: 2022, week: 1 }, { year: 2022, week: 52 }, { year: 2025, week: 11 }]) {
            for (let weekDay = 1; weekDay <= 7; weekDay++) {
                expect(getWeek(toCalendarDate(yearWeek, weekDay))).toEqual(yearWeek);
            }
        }
    });

    it("yearWeekIter yields each week in range, including in Fri/Sat/Sun-start years", () => {
        expect([...yearWeekIter({ year: 2022, week: 1 }, { year: 2022, week: 3 })]).toEqual([
            { year: 2022, week: 1 },
            { year: 2022, week: 2 },
            { year: 2022, week: 3 },
        ]);
    });
});
