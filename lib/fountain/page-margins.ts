// Whether a screenplay's pages on screen keep the printed margins (1.5in
// left for binding, 1in elsewhere) or trade them for a narrow even margin, so
// the text reads larger. Printing always uses the printed margins.

export const PAGE_MARGINS_STORAGE_KEY = "markdown-reader:screenplay-margins";

export type ScreenplayPageMargins = "print" | "tight";

export const DEFAULT_PAGE_MARGINS: ScreenplayPageMargins = "print";

/** Reads a stored choice, falling back to the printed margins. */
export function parseStoredPageMargins(
  value: null | string,
): ScreenplayPageMargins {
  return value === "tight" ? "tight" : DEFAULT_PAGE_MARGINS;
}
