// Whether a screenplay's pages follow the theme, dark in dark mode, or stay
// white like printed paper in every theme.

export const PAGE_PAPER_STORAGE_KEY = "markdown-reader:screenplay-paper";

export type ScreenplayPagePaper = "theme" | "white";

export const DEFAULT_PAGE_PAPER: ScreenplayPagePaper = "theme";

/** Reads a stored choice, falling back to pages that follow the theme. */
export function parseStoredPagePaper(
  value: null | string,
): ScreenplayPagePaper {
  return value === "white" ? "white" : DEFAULT_PAGE_PAPER;
}
