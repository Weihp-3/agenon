import { describe, expect, test } from "bun:test";

import {
  buildPageHref,
  hasNextPage,
  parsePage,
  skipForPage,
} from "@/lib/pagination";

describe("parsePage", () => {
  test("defaults to page 1 when the parameter is absent", () => {
    expect(parsePage(undefined)).toBe(1);
  });

  test("accepts a valid page number", () => {
    expect(parsePage("3")).toBe(3);
  });

  test("falls back to page 1 for malformed, zero, and negative values", () => {
    expect(parsePage("abc")).toBe(1);
    expect(parsePage("0")).toBe(1);
    expect(parsePage("-2")).toBe(1);
    expect(parsePage(["2", "3"])).toBe(2);
  });

  test("clamps absurdly large pages", () => {
    expect(parsePage("99999999")).toBe(50000);
  });
});

describe("pagination helpers", () => {
  test("computes the Prisma skip from the page number", () => {
    expect(skipForPage(3, 20)).toBe(40);
  });

  test("builds links for the next page and keeps page 1 clean", () => {
    expect(buildPageHref("/riwayat", 2)).toBe("/riwayat?page=2");
    expect(buildPageHref("/riwayat", 1)).toBe("/riwayat");
  });

  test("reports a next page only when more rows exist", () => {
    expect(hasNextPage(20, 1, 20)).toBe(false);
    expect(hasNextPage(21, 1, 20)).toBe(true);
  });
});
