import type { CloudLink } from "@/lib/cloud/link";

// `sourceLine` is the 1-based markdown line each block starts on — a stable key
// shared with the react-markdown-rendered DOM (same remark parser), used to sync
// the read-aloud highlight. Lists/tables also carry per-item/per-row lines so the
// highlight can target the specific <li>/<tr> being read.
export type MarkdownBlock = { sourceLine: number } & (
  | {
      id: string;
      level: number;
      // Screenplays only: a scene's length in eighths of a page, the
      // printed page a heading falls on, and the lines flagged under it.
      eighths?: number;
      flags?: number;
      page?: number;
      text: string;
      type: "heading";
    }
  | {
      // Screenplays only: the character who speaks this passage.
      speaker?: string;
      text: string;
      type: "paragraph";
    }
  | {
      ordered: boolean;
      items: string[];
      itemLines: number[];
      type: "list";
    }
  | {
      text: string;
      type: "blockquote";
    }
  | {
      code: string;
      language: string;
      type: "code";
    }
  | {
      type: "hr";
    }
  | {
      headerLine: number;
      headers: string[];
      rowLines: number[];
      rows: string[][];
      type: "table";
    }
);

export type HeadingBlock = Extract<MarkdownBlock, { type: "heading" }>;

type LoadedFileBase = {
  // Set when the document is also kept in the cloud (lib/cloud/link.ts).
  cloud?: CloudLink;
  content: string;
  lastModified: number;
  name: string;
  size: number;
};

export type LoadedMarkdownFile = LoadedFileBase & {
  kind: "markdown";
  source: "file" | "paste";
};

export type LoadedPdfFile = LoadedFileBase & {
  kind: "pdf";
  originalData: ArrayBuffer;
  pageCount: number;
  source: "file";
};

// A Fountain screenplay. `content` is the original Fountain text, which the
// screenplay preview parses on render and Source view edits directly.
export type LoadedScreenplayFile = LoadedFileBase & {
  kind: "screenplay";
  source: "file";
};

// Any other text file: prose, data or code, shown by its name's format
// (lib/text/format.ts). `content` is the decoded text with line endings
// normalized to "\n".
export type LoadedTextFile = LoadedFileBase & {
  kind: "text";
  source: "file";
};

export type LoadedFile =
  | LoadedMarkdownFile
  | LoadedPdfFile
  | LoadedScreenplayFile
  | LoadedTextFile;

export type ReaderView = "original" | "preview" | "source";

export type ReaderTabGroupColor =
  | "blue"
  | "cyan"
  | "green"
  | "orange"
  | "pink"
  | "purple";

export type ReaderTabGroup = {
  collapsed: boolean;
  color: ReaderTabGroupColor;
  id: string;
  name: string;
};

export type ReaderTab = {
  activeHeadingId: null | string;
  error: null | string;
  file: LoadedFile | null;
  groupId: null | string;
  id: string;
  view: ReaderView;
};

export type ReaderState = {
  activeTabId: string;
  groups: ReaderTabGroup[];
  tabs: ReaderTab[];
};

export type DocumentStats = {
  lines: number;
  readingMinutes: number;
  // Text files only: characters, and a table's rows and columns.
  characters?: number;
  columns?: number;
  rows?: number;
  // Screenplays only: printed pages and scene headings.
  pages?: number;
  scenes?: number;
  words: number;
};
