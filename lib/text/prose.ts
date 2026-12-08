import type { MarkdownBlock } from "@/lib/markdown/types";

export type ProseParagraph = { line: number; text: string };

// Plain text is read as paragraphs: runs of lines between blank lines. Each
// keeps the line it starts on, which ties the preview to read-aloud.
export function getProseParagraphs(content: string): ProseParagraph[] {
  const paragraphs: ProseParagraph[] = [];
  let lines: string[] = [];
  let start = 1;

  content.split("\n").forEach((line, index) => {
    if (line.trim() === "") {
      if (lines.length > 0) {
        paragraphs.push({ line: start, text: lines.join("\n") });
        lines = [];
      }

      return;
    }

    if (lines.length === 0) {
      start = index + 1;
    }

    lines.push(line);
  });

  if (lines.length > 0) {
    paragraphs.push({ line: start, text: lines.join("\n") });
  }

  return paragraphs;
}

export function getProseBlocks(content: string): MarkdownBlock[] {
  return getProseParagraphs(content).map(({ line, text }) => ({
    sourceLine: line,
    // Hard-wrapped lines read on as one passage.
    text: text.replace(/\s*\n\s*/g, " ").trim(),
    type: "paragraph",
  }));
}
