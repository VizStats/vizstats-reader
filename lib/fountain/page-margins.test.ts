import { describe, expect, it } from "vitest";

import { DEFAULT_PAGE_MARGINS, parseStoredPageMargins } from "./page-margins";

describe("screenplay page margins", () => {
  it("keeps the printed margins unless tight ones were chosen", () => {
    expect(DEFAULT_PAGE_MARGINS).toBe("print");
    expect(parseStoredPageMargins(null)).toBe("print");
    expect(parseStoredPageMargins("print")).toBe("print");
    expect(parseStoredPageMargins("wide")).toBe("print");
    expect(parseStoredPageMargins("tight")).toBe("tight");
  });
});
