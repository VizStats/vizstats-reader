// How wide a Markdown document's page is. The reader may widen or narrow it;
// screenplays and PDFs keep their fixed pages.

export const PAGE_WIDTH_STORAGE_KEY = "markdown-reader:page-width";

/** The page's width when nothing has been chosen: a comfortable measure. */
export const DEFAULT_PAGE_WIDTH = 768;

/** Narrower than this and a page reads as a column, not a page. */
export const MIN_PAGE_WIDTH = 480;

/** The page never grows past this, however wide the window. */
export const MAX_PAGE_WIDTH = 2400;

/** One arrow-key press on a page edge. */
export const PAGE_WIDTH_STEP = 48;

export function clampPageWidth(width: number) {
  if (!Number.isFinite(width)) {
    return DEFAULT_PAGE_WIDTH;
  }

  return Math.round(Math.min(MAX_PAGE_WIDTH, Math.max(MIN_PAGE_WIDTH, width)));
}

/** Reads a stored width, falling back to the default for anything else. */
export function parseStoredPageWidth(value: null | string) {
  if (value === null || value.trim() === "") {
    return DEFAULT_PAGE_WIDTH;
  }

  const width = Number(value);

  return Number.isFinite(width) ? clampPageWidth(width) : DEFAULT_PAGE_WIDTH;
}

/**
 * The width after dragging one edge of a centred page by `delta` pixels: both
 * edges move together, so the page grows by twice the drag. The left edge
 * grows the page when dragged left.
 */
export function getDraggedPageWidth(
  startWidth: number,
  delta: number,
  edge: "left" | "right",
) {
  return clampPageWidth(startWidth + (edge === "right" ? delta : -delta) * 2);
}
