"use client";

import { AArrowDown, AArrowUp, ALargeSmall, RotateCcw } from "lucide-react";
import { useId } from "react";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useTextSize } from "@/hooks/use-text-size";
import {
  DEFAULT_TEXT_SIZE,
  TEXT_SIZES,
  formatTextSize,
  snapTextSize,
  stepTextSize,
} from "@/lib/markdown/text-size";
import { cn } from "@/lib/utils";

/** The dock's text size: a slider across the sizes on offer, a step down and
 *  up at either end, and a way back to the default beside the size. */
export function TextSizeControl() {
  const [size, setSize] = useTextSize();
  const sliderId = useId();
  const index = TEXT_SIZES.indexOf(snapTextSize(size) as never);
  const label = formatTextSize(size);
  const isDefault = size === DEFAULT_TEXT_SIZE;

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            aria-label={`Text size, ${label}`}
            className="shrink-0 rounded-full"
            size="icon-sm"
            title="Text size"
            type="button"
            variant="ghost"
          />
        }
      >
        <ALargeSmall aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 gap-3" side="top">
        {/* Reset keeps its place even when hidden, so the panel never
            changes size under the reader's thumb. */}
        <div className="flex items-center justify-between gap-2">
          <label className="text-sm font-medium" htmlFor={sliderId}>
            Text size
          </label>
          <div className="flex items-center gap-1">
            <Button
              aria-hidden={isDefault}
              className={cn("rounded-full", isDefault && "invisible")}
              onClick={() => setSize(DEFAULT_TEXT_SIZE)}
              size="xs"
              tabIndex={isDefault ? -1 : undefined}
              title={`Reset to ${formatTextSize(DEFAULT_TEXT_SIZE)}`}
              type="button"
              variant="secondary"
            >
              <RotateCcw aria-hidden="true" data-icon="inline-start" />
              Reset
            </Button>
            <span className="text-xs tabular-nums text-muted-foreground">
              {label}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            aria-label="Smaller text"
            className="shrink-0 rounded-full"
            disabled={index === 0}
            onClick={() => setSize(stepTextSize(size, -1))}
            size="icon-sm"
            type="button"
            variant="secondary"
          >
            <AArrowDown aria-hidden="true" />
          </Button>
          <input
            aria-valuetext={label}
            className="h-1.5 min-w-0 flex-1 accent-[#03444A] dark:accent-[#58D1E2]"
            id={sliderId}
            max={TEXT_SIZES.length - 1}
            min={0}
            onChange={(event) =>
              setSize(TEXT_SIZES[Number(event.currentTarget.value)])
            }
            step={1}
            type="range"
            value={index}
          />
          <Button
            aria-label="Larger text"
            className="shrink-0 rounded-full"
            disabled={index === TEXT_SIZES.length - 1}
            onClick={() => setSize(stepTextSize(size, 1))}
            size="icon-sm"
            type="button"
            variant="secondary"
          >
            <AArrowUp aria-hidden="true" />
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
