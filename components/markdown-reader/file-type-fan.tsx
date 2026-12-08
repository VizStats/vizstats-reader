import {
  BookOpenText,
  Clapperboard,
  CodeXml,
  Hash,
  Sheet,
  type LucideIcon,
} from "lucide-react";
import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";

type FanFile = {
  glyph: LucideIcon;
  label: string;
  // Where the page sits in the fan: across, down, and its tilt.
  rotate: number;
  tint: string;
  x: number;
  y: number;
};

// A few of the files the reader opens, fanned like pages in a hand: data,
// code, Markdown in front, a PDF and a screenplay. Each is a soft page tinted
// by its kind, with a folded corner, a glyph and its extension.
const FILES: FanFile[] = [
  {
    glyph: Sheet,
    label: "CSV",
    rotate: -16,
    tint: "oklch(0.64 0.13 150)",
    x: -96,
    y: 14,
  },
  {
    glyph: CodeXml,
    label: "PY",
    rotate: -8,
    tint: "oklch(0.62 0.15 295)",
    x: -50,
    y: 3,
  },
  {
    glyph: Hash,
    label: "MD",
    rotate: 0,
    tint: "oklch(0.64 0.11 215)",
    x: 0,
    y: 0,
  },
  {
    glyph: BookOpenText,
    label: "PDF",
    rotate: 8,
    tint: "oklch(0.62 0.17 25)",
    x: 50,
    y: 3,
  },
  {
    glyph: Clapperboard,
    label: "FDX",
    rotate: 16,
    tint: "oklch(0.72 0.13 75)",
    x: 96,
    y: 14,
  },
];

// The pages fan wider while the card is hovered, and wider still while a
// file is dragged over it, as if making room.
export function FileTypeFan({ isDragging }: { isDragging: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative h-24 w-64 [--spread:1] group-hover/drop:[--spread:1.1]",
        isDragging && "[--spread:1.25] group-hover/drop:[--spread:1.25]",
      )}
    >
      {FILES.map((file) => {
        const isFront = file.x === 0;
        const Glyph = file.glyph;

        return (
          <div
            className={cn(
              "file-fan-page absolute top-1 left-1/2 transition-transform duration-300 ease-out motion-reduce:transition-none",
              isFront ? "z-10 h-[4.75rem] w-[3.8rem]" : "h-[4.1rem] w-[3.3rem]",
            )}
            key={file.label}
            style={
              {
                "--rotate": `${file.rotate}deg`,
                "--tint": file.tint,
                "--x": `${file.x}px`,
                "--y": `${file.y}px`,
              } as CSSProperties
            }
          >
            <svg
              className="absolute inset-0 size-full overflow-visible"
              viewBox="0 0 48 60"
            >
              <path
                className="file-fan-sheet"
                d="M10 0H31L48 17V50A10 10 0 0 1 38 60H10A10 10 0 0 1 0 50V10A10 10 0 0 1 10 0Z"
              />
              <path className="file-fan-fold" d="M31 0V9A8 8 0 0 0 39 17H48Z" />
            </svg>
            <Glyph
              className={cn(
                "absolute left-1/2 -translate-x-1/2 text-(--tint)",
                isFront ? "top-[38%] size-5" : "top-[38%] size-4",
              )}
              strokeWidth={2.25}
            />
            <span
              className={cn(
                "absolute inset-x-0 bottom-[12%] text-center font-semibold tracking-wide text-(--tint)",
                isFront ? "text-[10px]" : "text-[9px]",
              )}
            >
              {file.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
