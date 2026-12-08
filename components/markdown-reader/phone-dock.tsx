"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AudioLines, Headphones, SlidersHorizontal, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Panel = "actions" | "read";

// Popups the panels open (menus, popovers, dialogs) are portalled out of the
// dock; a tap inside one is still a tap in the dock.
const DOCK_POPUPS = [
  '[data-slot="popover-content"]',
  '[data-slot="dropdown-menu-content"]',
  '[data-slot="dropdown-menu-sub-content"]',
  '[data-slot="tooltip-content"]',
  '[role="menu"]',
  '[role="dialog"]',
  '[role="listbox"]',
].join(", ");

// On a phone the dock gives the page back: two round buttons in the corner,
// read aloud and the document's actions, each opening its pill above them. A
// tap outside, Escape, or the button again puts the pill away.
export function PhoneDock({
  actions,
  appControls,
  canReadAloud,
  isReading,
  readAloud,
}: {
  actions: ReactNode;
  // Storage and theme, at the pill's end after a thin rule.
  appControls: ReactNode;
  canReadAloud: boolean;
  isReading: boolean;
  readAloud: ReactNode;
}) {
  const [panel, setPanel] = useState<null | Panel>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const openPanel = panel === "read" && !canReadAloud ? null : panel;

  useEffect(() => {
    if (!openPanel) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      const target = event.target;

      if (
        target instanceof Element &&
        (dockRef.current?.contains(target) || target.closest(DOCK_POPUPS))
      ) {
        return;
      }

      setPanel(null);
    }

    function handleKeyDown(event: KeyboardEvent) {
      // A menu or popover open inside the pill takes its own Escape first.
      if (event.key === "Escape" && !document.querySelector(DOCK_POPUPS)) {
        setPanel(null);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openPanel]);

  function toggle(next: Panel) {
    setPanel((current) => (current === next ? null : next));
  }

  return (
    <div
      className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex flex-col items-end gap-2 px-3"
      ref={dockRef}
    >
      {openPanel ? (
        <div
          className="pointer-events-auto flex max-w-full origin-bottom-right flex-col items-end gap-2 animate-in duration-150 fade-in-0 zoom-in-95 slide-in-from-bottom-1 motion-reduce:animate-none"
          id="phone-dock-panel"
        >
          {openPanel === "read" ? (
            readAloud
          ) : (
            <>
              {/* The app's own controls get a pill of their own, so the
                  document's actions keep the full width of a phone. */}
              <div className="overlay-surface flex items-center gap-0.5 rounded-full p-1">
                {appControls}
              </div>
              {actions ? (
                <div className="overlay-surface flex max-w-full items-center gap-0.5 rounded-full p-1">
                  {actions}
                </div>
              ) : null}
            </>
          )}
        </div>
      ) : null}

      <div className="pointer-events-auto flex items-center gap-2">
        {canReadAloud ? (
          <Button
            aria-controls={
              openPanel === "read" ? "phone-dock-panel" : undefined
            }
            aria-expanded={openPanel === "read"}
            aria-label={
              openPanel === "read" ? "Hide read aloud" : "Show read aloud"
            }
            className="size-11 rounded-full shadow-overlay [&_svg:not([class*='size-'])]:size-5"
            onClick={() => toggle("read")}
            size="icon"
            type="button"
          >
            {openPanel === "read" ? (
              <X aria-hidden="true" />
            ) : isReading ? (
              // While a read runs with its pill put away, the button says so.
              <AudioLines
                aria-hidden="true"
                className="motion-safe:animate-pulse"
              />
            ) : (
              <Headphones aria-hidden="true" />
            )}
          </Button>
        ) : null}
        <Button
          aria-controls={
            openPanel === "actions" ? "phone-dock-panel" : undefined
          }
          aria-expanded={openPanel === "actions"}
          aria-label={
            openPanel === "actions"
              ? "Hide document actions"
              : "Show document actions"
          }
          className={cn(
            "overlay-surface size-11 rounded-full text-foreground hover:bg-paper [&_svg:not([class*='size-'])]:size-5",
            openPanel === "actions" && "bg-paper",
          )}
          onClick={() => toggle("actions")}
          size="icon"
          type="button"
          variant="ghost"
        >
          {openPanel === "actions" ? (
            <X aria-hidden="true" />
          ) : (
            <SlidersHorizontal aria-hidden="true" />
          )}
        </Button>
      </div>
    </div>
  );
}
