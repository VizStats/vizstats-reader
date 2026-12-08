// How large a document's text reads. One scale for every tab and view in this
// browser; the page keeps its size, only the text and its spacing change.

export const TEXT_SIZE_STORAGE_KEY = "markdown-reader:text-size";

/**
 * The sizes on offer, as shares of the default. The smallest is tiny on
 * purpose: a whole section at a glance, like a page held at arm's length.
 */
export const TEXT_SIZES = [
  0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.25, 1.4, 1.6,
] as const;

export const DEFAULT_TEXT_SIZE = 1;

/** The offered size nearest to `size`, or the default for anything else. */
export function snapTextSize(size: number) {
  if (!Number.isFinite(size)) {
    return DEFAULT_TEXT_SIZE;
  }

  return TEXT_SIZES.reduce<number>(
    (nearest, option) =>
      Math.abs(option - size) < Math.abs(nearest - size) ? option : nearest,
    TEXT_SIZES[0],
  );
}

/** Reads a stored size, falling back to the default for anything else. */
export function parseStoredTextSize(value: null | string) {
  if (value === null || value.trim() === "") {
    return DEFAULT_TEXT_SIZE;
  }

  return snapTextSize(Number(value));
}

/** The next size up (`1`) or down (`-1`), held at either end. */
export function stepTextSize(size: number, direction: -1 | 1) {
  const index = TEXT_SIZES.indexOf(snapTextSize(size) as never);
  const next = Math.min(TEXT_SIZES.length - 1, Math.max(0, index + direction));

  return TEXT_SIZES[next];
}

/** The size as the reader sees it, e.g. "40%". */
export function formatTextSize(size: number) {
  return `${Math.round(size * 100)}%`;
}
