import { describe, expect, test } from "bun:test";

import { buyHrefForSession } from "@/lib/buy-link";

describe("buyHrefForSession", () => {
  test("sends signed-in users straight to the cart", () => {
    expect(buyHrefForSession(true)).toBe("/pembelian");
  });

  test("sends guests to login and returns them to the cart afterwards", () => {
    expect(buyHrefForSession(false)).toBe("/login?callbackUrl=/pembelian");
  });
});
