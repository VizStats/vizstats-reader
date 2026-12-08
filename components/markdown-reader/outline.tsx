"use client";

import { Flag, ListTree } from "lucide-react";

import { formatEighths } from "@/lib/fountain/paginate";
import type { HeadingBlock } from "@/lib/markdown/types";
import { cn } from "@/lib/utils";

export function Outline({
  activeHeadingId,
  headings,
}: {
  activeHeadingId: null | string;
  headings: HeadingBlock[];
}) {
  // Screenplays add a scene length (in eighths of a page) and a page column.
  const showPages = headings.some((heading) => heading.page);
  const showLengths = headings.some((heading) => heading.eighths);

  return (
    <div className="flex min-h-0 flex-1 flex-col p-3 text-card-foreground">
      <div className="flex items-center gap-2 px-2 pb-1">
        <ListTree className="size-4 text-muted-foreground" />
        <h2 className="flex-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          Outline
        </h2>
        {showPages ? (
          <div
            aria-hidden="true"
            className="flex shrink-0 gap-2 pr-2 text-[0.65rem] font-medium uppercase tracking-wide text-muted-foreground"
          >
            {showLengths ? (
              <span className="w-11 text-right">Length</span>
            ) : null}
            <span className="w-7 text-right">Page</span>
          </div>
        ) : null}
      </div>
      {headings.length > 0 ? (
        <nav className="mt-1 min-h-0 flex-1 space-y-0.5 overflow-auto p-1 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-muted-foreground/30 scrollbar-hover:scrollbar-thumb-muted-foreground/50">
          {headings.map((heading) => {
            const isActive = heading.id === activeHeadingId;

            return (
              <a
                aria-current={isActive ? "location" : undefined}
                className={cn(
                  "flex items-baseline gap-2 rounded-xl px-2.5 py-1.5 text-sm transition-colors",
                  isActive
                    ? "bg-paper font-medium text-foreground shadow-xs"
                    : "text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground",
                )}
                href={`#${heading.id}`}
                key={heading.id}
                style={{
                  paddingLeft: `${(heading.level - 1) * 0.75 + 0.625}rem`,
                }}
              >
                <span className="min-w-0 flex-1 truncate">{heading.text}</span>
                {heading.flags ? (
                  <span
                    className="flex shrink-0 items-center gap-0.5 self-center text-xs tabular-nums text-[#03444A] dark:text-[#58D1E2]"
                    title={`${heading.flags} flagged ${
                      heading.flags === 1 ? "line" : "lines"
                    }`}
                  >
                    <Flag aria-hidden="true" className="size-3 fill-current" />
                    <span className="sr-only">
                      {heading.flags} flagged{" "}
                      {heading.flags === 1 ? "line" : "lines"}
                    </span>
                    <span aria-hidden="true">{heading.flags}</span>
                  </span>
                ) : null}
                {showLengths ? (
                  <span
                    aria-label={
                      heading.eighths
                        ? `${formatEighths(heading.eighths)} pages long`
                        : undefined
                    }
                    className="w-11 shrink-0 text-right text-xs tabular-nums text-muted-foreground"
                  >
                    {heading.eighths ? formatEighths(heading.eighths) : null}
                  </span>
                ) : null}
                {showPages ? (
                  <span
                    aria-label={
                      heading.page ? `page ${heading.page}` : undefined
                    }
                    className="w-7 shrink-0 text-right text-xs tabular-nums text-muted-foreground"
                  >
                    {heading.page}
                  </span>
                ) : null}
              </a>
            );
          })}
        </nav>
      ) : (
        <p className="mt-3 px-2 text-sm text-muted-foreground">
          Headings from the document will appear here.
        </p>
      )}
    </div>
  );
}
