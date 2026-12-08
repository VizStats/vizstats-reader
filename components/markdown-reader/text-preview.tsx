"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";

import { usePreviewTracking } from "@/hooks/use-preview-tracking";
import { parseDelimited } from "@/lib/text/delimited";
import { getTextFormat, type TextFormat } from "@/lib/text/format";
import { highlightCode, type HighlightedToken } from "@/lib/text/highlight";
import { getProseParagraphs } from "@/lib/text/prose";
import { cn } from "@/lib/utils";

// Rows past this stay in Source; a page of thousands of rows reads as noise
// and slows the page down.
const MAX_TABLE_ROWS = 1000;
// A column is numeric, and set right-aligned, when every filled cell in its
// first rows is a number.
const NUMERIC_SAMPLE_ROWS = 200;
const NUMERIC =
  /^[-+]?(?:[$€£¥₦]\s?)?(?:\d{1,3}(?:[,\s]\d{3})+|\d+)?(?:\.\d+)?%?$/;

export function TextPreview({
  activeSentence,
  activeSourceLine,
  content,
  name,
  onActiveHeadingChange,
}: {
  activeSentence: null | string;
  activeSourceLine: null | number;
  content: string;
  name: string;
  onActiveHeadingChange: (headingId: string) => void;
}) {
  const format = useMemo(() => getTextFormat(name), [name]);

  if (content.trim() === "") {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        This file is empty.
      </p>
    );
  }

  if (format.kind === "prose") {
    return (
      <ProseText
        activeSentence={activeSentence}
        activeSourceLine={activeSourceLine}
        content={content}
        onActiveHeadingChange={onActiveHeadingChange}
      />
    );
  }

  if (format.kind === "table") {
    return <DelimitedText content={content} format={format} />;
  }

  return <CodeText content={content} format={format} />;
}

// Plain text reads as the Markdown preview does, paragraph by paragraph,
// with the writer's line breaks kept.
function ProseText({
  activeSentence,
  activeSourceLine,
  content,
  onActiveHeadingChange,
}: {
  activeSentence: null | string;
  activeSourceLine: null | number;
  content: string;
  onActiveHeadingChange: (headingId: string) => void;
}) {
  const articleRef = useRef<HTMLElement>(null);
  const paragraphs = useMemo(() => getProseParagraphs(content), [content]);

  usePreviewTracking(articleRef, {
    activeSentence,
    activeSourceLine,
    content,
    onActiveHeadingChange,
  });

  return (
    <article
      className="markdown-preview"
      data-readable-root="preview"
      ref={articleRef}
    >
      {paragraphs.map((paragraph) => (
        <p
          className="break-words whitespace-pre-wrap"
          data-source-line={paragraph.line}
          key={paragraph.line}
        >
          {paragraph.text}
        </p>
      ))}
    </article>
  );
}

function DelimitedText({
  content,
  format,
}: {
  content: string;
  format: Extract<TextFormat, { kind: "table" }>;
}) {
  const table = useMemo(
    () => parseDelimited(content, format.delimiter),
    [content, format.delimiter],
  );
  const [header = [], ...rows] = table.rows;
  const shownRows = rows.slice(0, MAX_TABLE_ROWS);
  const numeric = useMemo(
    () =>
      Array.from({ length: table.columns }, (_, column) => {
        const filled = table.rows
          .slice(1, NUMERIC_SAMPLE_ROWS + 1)
          .map((row) => row[column]?.trim() ?? "")
          .filter(Boolean);

        return (
          filled.length > 0 && filled.every((value) => NUMERIC.test(value))
        );
      }),
    [table],
  );
  const columns = Array.from({ length: table.columns }, (_, index) => index);

  return (
    <div className="markdown-preview">
      <div className="table-wrap">
        <table className="text-table">
          <thead>
            <tr>
              {columns.map((column) => (
                <th
                  className={cn(numeric[column] && "text-right")}
                  key={column}
                  scope="col"
                >
                  {header[column] ?? ""}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shownRows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {columns.map((column) => (
                  <td
                    className={cn(numeric[column] && "text-right tabular-nums")}
                    key={column}
                  >
                    {row[column] ?? ""}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > shownRows.length ? (
        <p className="text-sm text-muted-foreground">
          Showing the first {shownRows.length.toLocaleString()} of{" "}
          {rows.length.toLocaleString()} rows. Source holds every row.
        </p>
      ) : null}
    </div>
  );
}

type Highlight = {
  content: string;
  language: string;
  lines: HighlightedToken[][];
};

// Code, data and logs keep their lines exactly, numbered, and coloured by
// language once the highlighter has loaded.
function CodeText({
  content,
  format,
}: {
  content: string;
  format: Extract<TextFormat, { kind: "code" }>;
}) {
  const { language, wrap } = format;
  const [highlight, setHighlight] = useState<Highlight | null>(null);
  const lines = useMemo(() => {
    const split = content.split("\n");

    // A final newline ends the last line; it does not start another.
    return split.length > 1 && split.at(-1) === "" ? split.slice(0, -1) : split;
  }, [content]);

  useEffect(() => {
    if (!language) {
      return;
    }

    let cancelled = false;

    highlightCode(content, language)
      .then((tokens) => {
        if (!cancelled && tokens) {
          setHighlight({ content, language, lines: tokens });
        }
      })
      .catch(() => {
        // Unhighlighted lines are still the whole file.
      });

    return () => {
      cancelled = true;
    };
  }, [content, language]);

  // Colours from an earlier text or language never paint the current one.
  const tokens =
    highlight?.content === content && highlight.language === language
      ? highlight.lines
      : null;

  return (
    <pre
      className={cn("code-text", wrap && "code-text-wrap")}
      data-readable-root="preview"
      style={
        { "--gutter": `${String(lines.length).length}ch` } as CSSProperties
      }
    >
      <code>
        {lines.map((line, index) => (
          <span className="code-line" key={index}>
            {tokens?.[index]
              ? tokens[index].map((token, tokenIndex) => (
                  <span
                    className="code-token"
                    key={tokenIndex}
                    style={
                      {
                        "--shiki-dark": token.dark,
                        "--shiki-light": token.light,
                      } as CSSProperties
                    }
                  >
                    {token.content}
                  </span>
                ))
              : line}
          </span>
        ))}
      </code>
    </pre>
  );
}
