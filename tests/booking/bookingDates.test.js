import { describe, expect, it } from "vitest";
import {
  bookingToday,
  bookable,
  bookingDateBar,
  shiftDay,
} from "../../src/pages/bookARound/bookingDates";

describe("Scottish tee time dates", () => {
  const today = "2026-12-30";

  it("uses Scottish midnight in summer and winter", () => {
    expect(bookingToday(new Date("2026-06-30T23:30Z"))).toBe("2026-07-01");
    expect(bookingToday(new Date("2026-12-30T23:30Z"))).toBe(today);
  });

  it("rejects past, malformed and impossible dates", () => {
    for (const date of ["2026-12-29", "2027-02-29", "2027-13-02", "", null]) {
      expect(bookable(date, today)).toBe(false);
    }
    expect(bookable(today, today)).toBe(true);
  });

  it("moves by calendar days across leap years and clock changes", () => {
    expect(shiftDay("2028-03-01", -1)).toBe("2028-02-29");
    expect(shiftDay("2027-03-28", 1)).toBe("2027-03-29");
    expect(shiftDay("2027-10-31", 1)).toBe("2027-11-01");
  });

  it("disables previous today and keeps the five days in range", () => {
    const el = document.createElement("div");
    el.innerHTML = bookingDateBar(today, today);
    expect(el.querySelector('[aria-label="Previous day"]').disabled).toBe(true);
    expect(el.querySelector("input").min).toBe(today);
    expect(
      [...el.querySelectorAll("[aria-pressed]")].map((b) => b.dataset.date),
    ).toEqual([today, "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"]);
    expect(el.querySelector('[aria-pressed="true"]').dataset.date).toBe(today);
  });

  it("allows a return to today from tomorrow", () => {
    const el = document.createElement("div");
    el.innerHTML = bookingDateBar("2026-12-31", today);
    expect(el.querySelector('[aria-label="Previous day"]').dataset.date).toBe(
      today,
    );
  });
});
