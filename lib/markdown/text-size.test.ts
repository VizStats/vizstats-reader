import { describe, expect, it } from "vitest";

import {
  DEFAULT_TEXT_SIZE,
  TEXT_SIZES,
  formatTextSize,
  parseStoredTextSize,
  snapTextSize,
  stepTextSize,
} from "./text-size";

describe("text size", () => {
  it("offers a really small size and the default", () => {
    expect(TEXT_SIZES[0]).toBeLessThanOrEqual(0.4);
    expect(TEXT_SIZES).toContain(DEFAULT_TEXT_SIZE);
  });

  it("snaps any size to the nearest one on offer", () => {
    expect(snapTextSize(0.1)).toBe(0.4);
    expect(snapTextSize(0.93)).toBe(0.9);
    expect(snapTextSize(9)).toBe(1.6);
    expect(snapTextSize(Number.NaN)).toBe(DEFAULT_TEXT_SIZE);
  });

  it("reads a stored size, or the default when there is none", () => {
    expect(parseStoredTextSize(null)).toBe(DEFAULT_TEXT_SIZE);
    expect(parseStoredTextSize("")).toBe(DEFAULT_TEXT_SIZE);
    expect(parseStoredTextSize("big")).toBe(DEFAULT_TEXT_SIZE);
    expect(parseStoredTextSize("1.25")).toBe(1.25);
  });

  it("steps up and down, held at either end", () => {
    expect(stepTextSize(1, 1)).toBe(1.1);
    expect(stepTextSize(1, -1)).toBe(0.9);
    expect(stepTextSize(0.4, -1)).toBe(0.4);
    expect(stepTextSize(1.6, 1)).toBe(1.6);
  });

  it("shows the size as a percentage", () => {
    expect(formatTextSize(0.4)).toBe("40%");
    expect(formatTextSize(1.25)).toBe("125%");
  });
});
