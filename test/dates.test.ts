import { describe, expect, it } from "vitest";
import { addDays, monthRange, periodRange, todayISO, weekRange, weekday } from "@/lib/dates";

describe("dates", () => {
  it("weeks run Monday to Sunday", () => {
    expect(weekday("2026-12-21")).toBe(1); // Monday
    expect(weekday("2026-12-27")).toBe(7); // Sunday
    expect(weekRange("2026-12-27")).toEqual(["2026-12-21", "2026-12-27"]);
    expect(weekRange("2026-12-21")).toEqual(["2026-12-21", "2026-12-27"]);
  });

  it("a week across the new year stays one week", () => {
    expect(weekRange("2027-01-01")).toEqual(["2026-12-28", "2027-01-03"]);
  });

  it("addDays crosses months, years and DST without drifting", () => {
    expect(addDays("2027-03-27", 2)).toBe("2027-03-29"); // EU DST starts 28 Mar 2027
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
  });

  it("month and year ranges", () => {
    expect(monthRange(2028, 2)).toEqual(["2028-02-01", "2028-02-29"]);
    expect(periodRange("month", "2027-04-15")).toEqual(["2027-04-01", "2027-04-30"]);
    expect(periodRange("year", "2027-04-15")).toEqual(["2027-01-01", "2027-12-31"]);
    expect(periodRange("day", "2027-04-15")).toEqual(["2027-04-15", "2027-04-15"]);
  });

  it("today is the Amsterdam date, not UTC", () => {
    // 23:30 UTC on 31 Dec is already 1 Jan in Amsterdam (UTC+1).
    expect(todayISO("Europe/Amsterdam", new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
    expect(todayISO("Europe/Amsterdam", new Date("2027-06-30T21:59:00Z"))).toBe("2027-06-30");
    expect(todayISO("Europe/Amsterdam", new Date("2027-06-30T22:01:00Z"))).toBe("2027-07-01"); // UTC+2 in summer
  });
});
