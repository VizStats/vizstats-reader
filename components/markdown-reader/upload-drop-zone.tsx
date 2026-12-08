"use client";

import { ClipboardPaste, Upload } from "lucide-react";
import type { ClipboardEvent } from "react";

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
        "relative flex w-full flex-col items-center justify-center overflow-hidden rounded-3xl bg-paper px-8 py-12 text-center shadow-paper outline-2 -outline-offset-[10px] outline-dashed transition-[outline-color] focus-visible:ring-3 focus-visible:ring-ring/50",
        isDragging
          ? "text-[#03444A] outline-[#58D1E2] dark:text-[#58D1E2]"
          : "outline-foreground/10 hover:outline-[#58D1E2]/60",
      )}
      onPaste={onPaste}
      tabIndex={0}
    >
      <div className="relative z-10 flex max-w-md flex-col items-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary dark:bg-primary/25 dark:text-[#58D1E2]">
          <Upload className="size-6" aria-hidden="true" />
        </span>
        <h2 className="mt-5 text-xl font-semibold tracking-tight">
          Open any text file
        </h2>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          Code, notes, data, Markdown, screenplays and PDFs. Drop them here.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <Button
            className="h-9 rounded-full px-4"
            onClick={onChooseFile}
            type="button"
          >
            <Upload aria-hidden="true" />
            Choose file
          </Button>
          <Button
            className="h-9 rounded-full px-4"
            onClick={onPasteMarkdown}
            type="button"
            variant="secondary"
          >
            <ClipboardPaste aria-hidden="true" />
            Paste markdown
          </Button>
        </div>

        <p className="mt-4 text-xs text-muted-foreground">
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
      <p className="text-center text-xs text-muted-foreground">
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
