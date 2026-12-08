// The file picker accepts any file: whether it is text is read from its
// bytes when it opens (lib/text/decode.ts).
export const MAX_MARKDOWN_FILE_SIZE = 5 * 1024 * 1024;
export const MAX_PDF_FILE_SIZE = 25 * 1024 * 1024;
// Cap how many files one open/drop action turns into tabs, to avoid flooding
// the tab strip when a large selection or folder is dropped.
export const MAX_OPEN_FILES = 20;
