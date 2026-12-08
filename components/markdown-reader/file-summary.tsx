"use client";

import { PanelLeftClose } from "lucide-react";

import { DocumentKindIcon } from "@/components/markdown-reader/document-kind-icon";

import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { hasFinalDraftExtension } from "@/lib/fountain/fdx";
import { formatBytes, formatDate } from "@/lib/markdown/document";
import type { DocumentStats, LoadedFile } from "@/lib/markdown/types";
import { getTextFormat } from "@/lib/text/format";

export function FileSummary({
  file,
  onCollapse,
  stats,
}: {
  file: LoadedFile;
  onCollapse: () => void;
  stats: DocumentStats;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary dark:bg-primary/25 dark:text-[#58D1E2]">
          <DocumentKindIcon className="size-5" file={file} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold" title={file.name}>
            {file.name}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {file.kind === "screenplay" && hasFinalDraftExtension(file.name)
              ? // A Final Draft script holds converted Fountain, whose size
                // means nothing to the writer; where it came from does.
                "Final Draft ·"
              : `${formatBytes(file.size)} · ${
                  file.kind === "pdf"
                    ? [
                        file.pageCount,
                        file.pageCount === 1 ? "page" : "pages",
                        "· imported",
                      ].join(" ")
                    : file.kind === "text"
                      ? `${getTextFormat(file.name).label} ·`
                      : file.source === "paste"
                        ? "pasted"
                        : "edited"
                }`}{" "}
            {formatDate(file.lastModified)}
          </p>
        </div>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                aria-label="Collapse sidebar"
                aria-expanded="true"
                className="rounded-full text-muted-foreground hover:text-foreground"
                onClick={onCollapse}
                size="icon-sm"
                type="button"
                variant="ghost"
              />
            }
          >
            <PanelLeftClose aria-hidden="true" />
          </TooltipTrigger>
          <TooltipContent>Collapse sidebar</TooltipContent>
        </Tooltip>
      </div>

      {/* The document's numbers sit on one soft tile, apart by space. */}
      <dl className="grid grid-cols-3 rounded-2xl bg-paper py-2.5 shadow-xs">
        {file.kind === "screenplay" ? (
          // A screenplay page runs about a minute of screen time.
          <>
            <Stat label="Pages" value={(stats.pages ?? 0).toLocaleString()} />
            <Stat label="Scenes" value={(stats.scenes ?? 0).toLocaleString()} />
            <Stat label="Runtime" value={formatRuntime(stats.pages ?? 0)} />
          </>
        ) : file.kind === "text" && stats.rows !== undefined ? (
          <>
            <Stat label="Rows" value={stats.rows.toLocaleString()} />
            <Stat
              label="Columns"
              value={(stats.columns ?? 0).toLocaleString()}
            />
            <Stat label="Lines" value={stats.lines.toLocaleString()} />
          </>
        ) : file.kind === "text" && getTextFormat(file.name).kind === "code" ? (
          <>
            <Stat label="Lines" value={stats.lines.toLocaleString()} />
            <Stat label="Words" value={stats.words.toLocaleString()} />
            <Stat
              label="Characters"
              value={formatCount(stats.characters ?? 0)}
            />
          </>
        ) : (
          <>
            <Stat label="Words" value={stats.words.toLocaleString()} />
            <Stat
              label={file.kind === "pdf" ? "Pages" : "Lines"}
              value={(file.kind === "pdf"
                ? file.pageCount
                : stats.lines
              ).toLocaleString()}
            />
            <Stat label="Read" value={`${stats.readingMinutes}m`} />
          </>
        )}
      </dl>
    </div>
  );
}

// Large counts shorten so the tile keeps its three columns.
function formatCount(count: number) {
  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 1,
    notation: count >= 100_000 ? "compact" : "standard",
  }).format(count);
}

function formatRuntime(minutes: number) {
  return minutes < 60
    ? `${minutes}m`
    : `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col-reverse items-center px-2">
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd className="text-base font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
