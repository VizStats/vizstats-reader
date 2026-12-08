"use client";

import { useCallback, useSyncExternalStore } from "react";

import {
  DEFAULT_PAGE_WIDTH,
  PAGE_WIDTH_STORAGE_KEY,
  clampPageWidth,
  parseStoredPageWidth,
} from "@/lib/markdown/page-width";

// One width for every Markdown page in this browser, so both panes of a split
// view and every tab agree, and a reload keeps it.
const listeners = new Set<() => void>();
let cachedWidth: null | number = null;

function readWidth() {
  if (cachedWidth === null) {
    try {
      cachedWidth = parseStoredPageWidth(
        window.localStorage.getItem(PAGE_WIDTH_STORAGE_KEY),
      );
    } catch {
      cachedWidth = DEFAULT_PAGE_WIDTH;
    }
  }

  return cachedWidth;
}

function writeWidth(width: number, persist: boolean) {
  cachedWidth = clampPageWidth(width);

  if (persist) {
    try {
      window.localStorage.setItem(PAGE_WIDTH_STORAGE_KEY, String(cachedWidth));
    } catch {
      // Storage may be full or blocked; the width still holds for this visit.
    }
  }

  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function usePageWidth() {
  const width = useSyncExternalStore(
    subscribe,
    readWidth,
    () => DEFAULT_PAGE_WIDTH,
  );

  // While dragging the width changes on every move; it is saved once, when
  // the drag ends.
  const setWidth = useCallback(
    (next: number, { persist = true }: { persist?: boolean } = {}) =>
      writeWidth(next, persist),
    [],
  );

  return [width, setWidth] as const;
}
