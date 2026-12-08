import { describe, expect, it } from "vitest";

import { DEFAULT_PAGE_PAPER, parseStoredPagePaper } from "./page-paper";

describe("screenplay page paper", () => {
  it("follows the theme unless white pages were chosen", () => {
    expect(DEFAULT_PAGE_PAPER).toBe("theme");
    expect(parseStoredPagePaper(null)).toBe("theme");
    expect(parseStoredPagePaper("cream")).toBe("theme");
    expect(parseStoredPagePaper("white")).toBe("white");
  });
});
