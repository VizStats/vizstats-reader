"use client";

import { ClipboardPaste, Upload } from "lucide-react";
import type { ClipboardEvent } from "react";

import { FileTypeFan } from "@/components/markdown-reader/file-type-fan";
import { Button } from "@/components/ui/button";
import {
  MAX_MARKDOWN_FILE_SIZE,
  MAX_PDF_FILE_SIZE,
} from "@/lib/markdown/constants";
import { cn } from "@/lib/utils";

const MEGABYTE = 1024 * 1024;

type DropZoneProps = {
  isDragging: boolean;
  onChooseFile: () => void;
  onPaste: (event: ClipboardEvent<HTMLElement>) => void;
  onPasteMarkdown: () => void;
};

function UploadDropZone({
  isDragging,
  onChooseFile,
  onPaste,
  onPasteMarkdown,
}: DropZoneProps) {
  return (
    <div
      aria-label="Document input area"
      className={cn(
        // A sheet of paper on the canvas; its dashed inner edge says files
        // can be dropped here.
        "group/drop relative flex w-full flex-col items-center justify-center overflow-hidden rounded-2xl bg-paper px-5 py-8 text-center shadow-paper outline-2 -outline-offset-8 sm:rounded-3xl sm:px-8 sm:py-12 sm:-outline-offset-[10px] outline-dashed transition-[outline-color] focus-visible:ring-3 focus-visible:ring-ring/50",
        isDragging
          ? "text-[#03444A] outline-[#58D1E2] dark:text-[#58D1E2]"
          : "outline-foreground/10 hover:outline-[#58D1E2]/60",
      )}
      onPaste={onPaste}
      tabIndex={0}
    >
      <div className="relative z-10 flex max-w-md flex-col items-center">
        {/* On a phone the whole card steps down: a smaller fan, title,
            copy and buttons. */}
        <div className="max-sm:-my-1.5 max-sm:scale-[0.85]">
          <FileTypeFan isDragging={isDragging} />
        </div>
        <h2 className="mt-3 text-lg font-semibold tracking-tight sm:mt-4 sm:text-xl">
          Open any text file
        </h2>
        <p className="mt-1.5 max-w-md text-[13px] text-muted-foreground sm:mt-2 sm:text-sm">
          Code, notes, data, Markdown, screenplays and PDFs. Drop them here.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:mt-5">
          <Button
            className="h-8 rounded-full px-3.5 text-[13px] sm:h-9 sm:px-4 sm:text-sm"
            onClick={onChooseFile}
            type="button"
          >
            <Upload aria-hidden="true" />
            Choose file
          </Button>
          <Button
            className="h-8 rounded-full px-3.5 text-[13px] sm:h-9 sm:px-4 sm:text-sm"
            onClick={onPasteMarkdown}
            type="button"
            variant="secondary"
          >
            <ClipboardPaste aria-hidden="true" />
            Paste markdown
          </Button>
        </div>

        <p className="mt-3 text-[11px] text-muted-foreground sm:mt-4 sm:text-xs">
          Stays in your browser · up to {MAX_MARKDOWN_FILE_SIZE / MEGABYTE} MB,{" "}
          PDFs {MAX_PDF_FILE_SIZE / MEGABYTE} MB
        </p>
      </div>
    </div>
  );
}

export function EmptyPreview(props: DropZoneProps) {
  return (
    <>
      <UploadDropZone {...props} />
      <p className="text-center text-[11px] text-muted-foreground sm:text-xs">
        Made by{" "}
        <a
          className="rounded-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          href="https://www.vizstats.com"
          rel="noopener"
          target="_blank"
        >
          VizStats
        </a>
      </p>
    </>
  );
}
