import { describe, expect, it } from "vitest";

import {
  DEFAULT_PAGE_WIDTH,
  MAX_PAGE_WIDTH,
  MIN_PAGE_WIDTH,
  clampPageWidth,
  getDraggedPageWidth,
  parseStoredPageWidth,
} from "./page-width";

describe("page width", () => {
  it("keeps a width between the narrowest and widest page", () => {
    expect(clampPageWidth(100)).toBe(MIN_PAGE_WIDTH);
    expect(clampPageWidth(99_999)).toBe(MAX_PAGE_WIDTH);
    expect(clampPageWidth(900.4)).toBe(900);
    expect(clampPageWidth(Number.NaN)).toBe(DEFAULT_PAGE_WIDTH);
  });

  it("reads a stored width, or the default when there is none", () => {
    expect(parseStoredPageWidth(null)).toBe(DEFAULT_PAGE_WIDTH);
    expect(parseStoredPageWidth("")).toBe(DEFAULT_PAGE_WIDTH);
    expect(parseStoredPageWidth("wide")).toBe(DEFAULT_PAGE_WIDTH);
    expect(parseStoredPageWidth("1100")).toBe(1100);
    expect(parseStoredPageWidth("10")).toBe(MIN_PAGE_WIDTH);
  });

  it("grows a centred page by twice the drag, from either edge", () => {
    expect(getDraggedPageWidth(800, 50, "right")).toBe(900);
    expect(getDraggedPageWidth(800, -50, "left")).toBe(900);
    expect(getDraggedPageWidth(800, 50, "left")).toBe(700);
    expect(getDraggedPageWidth(800, -1000, "right")).toBe(MIN_PAGE_WIDTH);
  });
});
