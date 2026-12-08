"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";

import { usePageWidth } from "@/hooks/use-page-width";
import {
  DEFAULT_PAGE_WIDTH,
  MAX_PAGE_WIDTH,
  MIN_PAGE_WIDTH,
  PAGE_WIDTH_STEP,
  clampPageWidth,
  getDraggedPageWidth,
} from "@/lib/markdown/page-width";
import { cn } from "@/lib/utils";

type Edge = "left" | "right";

const EDGE_HINT = "Drag to change the page width. Double-click to reset.";

// A Markdown or text page the reader can widen or narrow by either edge, in
// Preview and in Source alike. The page stays centred, so both edges move
// together. Screenplays and PDFs keep fixed pages and never use this.
export function ResizablePage({
  children,
  fillHeight = false,
}: {
  children: ReactNode;
  // A page as tall as its view that scrolls inside itself (Source), rather
  // than one that scrolls with the view (Preview).
  fillHeight?: boolean;
}) {
  const [width, setWidth] = usePageWidth();
  const pageRef = useRef<HTMLDivElement>(null);
  const [draggingEdge, setDraggingEdge] = useState<Edge | null>(null);

  // While an edge is dragged the whole window keeps the resize cursor and no
  // text is selected as the pointer crosses it.
  useEffect(() => {
    if (!draggingEdge) {
      return;
    }

    const { style } = document.body;
    const previousCursor = style.cursor;
    const previousUserSelect = style.userSelect;

    style.cursor = "ew-resize";
    style.userSelect = "none";

    return () => {
      style.cursor = previousCursor;
      style.userSelect = previousUserSelect;
    };
  }, [draggingEdge]);

  // The room the page has: the canvas column inside its padding.
  function getAvailableWidth() {
    const column = pageRef.current?.parentElement;

    if (!column) {
      return MAX_PAGE_WIDTH;
    }

    const style = window.getComputedStyle(column);

    return (
      column.clientWidth -
      Number.parseFloat(style.paddingLeft) -
      Number.parseFloat(style.paddingRight)
    );
  }

  // Start from the width on screen, which a narrow window may hold below the
  // chosen one, so the edge never has a dead stretch before it moves.
  function getRenderedWidth() {
    return pageRef.current?.getBoundingClientRect().width ?? width;
  }

  function fitWidth(next: number) {
    return Math.min(
      clampPageWidth(next),
      Math.max(getAvailableWidth(), MIN_PAGE_WIDTH),
    );
  }

  function startDrag(event: ReactPointerEvent<HTMLDivElement>, edge: Edge) {
    if (event.button !== 0) {
      return;
    }

    event.preventDefault();

    const handle = event.currentTarget;
    const startX = event.clientX;
    const startWidth = getRenderedWidth();
    const maxWidth = Math.max(getAvailableWidth(), MIN_PAGE_WIDTH);
    let latestWidth = startWidth;

    handle.setPointerCapture(event.pointerId);
    setDraggingEdge(edge);

    const move = (moveEvent: PointerEvent) => {
      latestWidth = Math.min(
        maxWidth,
        getDraggedPageWidth(startWidth, moveEvent.clientX - startX, edge),
      );
      setWidth(latestWidth, { persist: false });
    };

    const end = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", end);
      handle.removeEventListener("pointercancel", end);
      setDraggingEdge(null);
      setWidth(latestWidth);
    };

    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>, edge: Edge) {
    const outward = edge === "right" ? "ArrowRight" : "ArrowLeft";
    const inward = edge === "right" ? "ArrowLeft" : "ArrowRight";
    let next: null | number = null;

    if (event.key === outward) {
      next = getRenderedWidth() + PAGE_WIDTH_STEP;
    } else if (event.key === inward) {
      next = getRenderedWidth() - PAGE_WIDTH_STEP;
    } else if (event.key === "Home") {
      next = MIN_PAGE_WIDTH;
    } else if (event.key === "End") {
      next = getAvailableWidth();
    } else if (event.key === "Enter") {
      next = DEFAULT_PAGE_WIDTH;
    }

    if (next !== null) {
      event.preventDefault();
      setWidth(fitWidth(next));
    }
  }

  return (
    <div
      ref={pageRef}
      className={cn(
        "group/page relative mx-auto w-full",
        fillHeight && "h-full",
      )}
      style={{ maxWidth: width }}
    >
      {children}

      {(["left", "right"] as const).map((edge) => (
        <div
          aria-label={
            edge === "left" ? "Page width, left edge" : "Page width, right edge"
          }
          aria-orientation="vertical"
          aria-valuemax={MAX_PAGE_WIDTH}
          aria-valuemin={MIN_PAGE_WIDTH}
          aria-valuenow={width}
          aria-valuetext={`${width} pixels wide`}
          className={cn(
            "group/edge absolute inset-y-0 z-10 hidden w-5 cursor-ew-resize touch-none select-none focus-visible:outline-none sm:block",
            edge === "left" ? "-left-5" : "-right-5",
          )}
          key={edge}
          onDoubleClick={() => setWidth(DEFAULT_PAGE_WIDTH)}
          onKeyDown={(event) => handleKeyDown(event, edge)}
          onPointerDown={(event) => startDrag(event, edge)}
          role="separator"
          tabIndex={0}
          title={EDGE_HINT}
        >
          {/* The grip stays level with the middle of the window while the
              page scrolls; a page that fills the view holds it at its own
              middle. */}
          <span
            aria-hidden="true"
            className={cn(
              fillHeight ? "relative" : "sticky",
              "top-1/2 mx-auto block h-14 w-1.5 -translate-y-1/2 rounded-full bg-foreground/15 opacity-0 transition-[opacity,background-color] group-hover/page:opacity-100 group-hover/edge:bg-foreground/40 group-focus-visible/edge:bg-primary group-focus-visible/edge:opacity-100",
              draggingEdge === edge && "bg-primary opacity-100",
            )}
          />
        </div>
      ))}
    </div>
  );
}
