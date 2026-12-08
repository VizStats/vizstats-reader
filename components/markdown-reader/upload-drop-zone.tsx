"use client";

import { ClipboardPaste, Upload } from "lucide-react";
import type { ClipboardEvent } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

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
          Open a document
        </h2>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          Drop a Markdown, Mermaid, Fountain, or PDF document anywhere in this panel,
          choose a file, or paste copied Markdown text.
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
          Files and pasted text stay in your browser. Nothing is uploaded.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5">
          {[".md", ".mmd", ".fountain", ".fdx", ".pdf", "PDFs up to 25 MB", "Local only"].map((label) => (
            <Badge
              className="rounded-full border-transparent bg-muted text-muted-foreground"
              key={label}
              variant="secondary"
            >
              {label}
            </Badge>
          ))}
        </div>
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
