import { describe, expect, test } from "bun:test";

import {
  parsePeriod,
  periodDayKeys,
  periodStart,
  wibDayKey,
} from "@/lib/report";

const NOW = new Date("2026-12-15T01:00:00Z"); // 08:00 WIB, 15 Des 2026

describe("parsePeriod", () => {
  test("defaults to the last 7 days", () => {
    expect(parsePeriod(undefined)).toBe("7d");
  });

  test("accepts known periods and rejects junk", () => {
    expect(parsePeriod("30d")).toBe("30d");
    expect(parsePeriod("month")).toBe("month");
    expect(parsePeriod("hack")).toBe("7d");
    expect(parsePeriod(["today", "30d"])).toBe("today");
  });
});

describe("periodStart", () => {
  test("starts today at midnight WIB", () => {
    expect(periodStart("today", NOW).toISOString()).toBe("2026-12-14T17:00:00.000Z");
  });

  test("starts the month at the first day, midnight WIB", () => {
    expect(periodStart("month", NOW).toISOString()).toBe("2026-11-30T17:00:00.000Z");
  });

  test("covers seven WIB days including today", () => {
    expect(periodStart("7d", NOW).toISOString()).toBe("2026-12-08T17:00:00.000Z");
    expect(periodDayKeys("7d", NOW)).toHaveLength(7);
  });
});

describe("wibDayKey", () => {
  test("groups by the Jakarta calendar day, not the UTC one", () => {
    expect(wibDayKey(new Date("2026-12-14T17:30:00Z"))).toBe("2026-12-15");
    expect(wibDayKey(new Date("2026-12-14T16:30:00Z"))).toBe("2026-12-14");
  });

  test("the last day key is today in WIB", () => {
    expect(periodDayKeys("7d", NOW).at(-1)).toBe("2026-12-15");
  });
});
