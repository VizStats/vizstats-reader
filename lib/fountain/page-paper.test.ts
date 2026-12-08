import { describe, expect, it } from "vitest";

import { DEFAULT_PAGE_PAPER, parseStoredPagePaper } from "./page-paper";

describe("screenplay page paper", () => {
  it("keeps pages white unless following the theme was chosen", () => {
    expect(DEFAULT_PAGE_PAPER).toBe("white");
    expect(parseStoredPagePaper(null)).toBe("white");
    expect(parseStoredPagePaper("cream")).toBe("white");
    expect(parseStoredPagePaper("theme")).toBe("theme");
  });
});
