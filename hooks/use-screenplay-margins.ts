"use client";

import { useCallback, useSyncExternalStore } from "react";

import {
  DEFAULT_PAGE_MARGINS,
  PAGE_MARGINS_STORAGE_KEY,
  parseStoredPageMargins,
  type ScreenplayPageMargins,
} from "@/lib/fountain/page-margins";

// One choice for every screenplay tab and both panes of a split view, kept
// across reloads.
const listeners = new Set<() => void>();
let cachedMargins: null | ScreenplayPageMargins = null;

function readMargins() {
  if (cachedMargins === null) {
    try {
      cachedMargins = parseStoredPageMargins(
        window.localStorage.getItem(PAGE_MARGINS_STORAGE_KEY),
      );
    } catch {
      cachedMargins = DEFAULT_PAGE_MARGINS;
    }
  }

  return cachedMargins;
}

function writeMargins(margins: ScreenplayPageMargins) {
  cachedMargins = margins;

  try {
    window.localStorage.setItem(PAGE_MARGINS_STORAGE_KEY, margins);
  } catch {
    // Storage may be full or blocked; the choice still holds for this visit.
  }

  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function useScreenplayMargins() {
  const margins = useSyncExternalStore(
    subscribe,
    readMargins,
    () => DEFAULT_PAGE_MARGINS,
  );
  const setMargins = useCallback(
    (next: ScreenplayPageMargins) => writeMargins(next),
    [],
  );

  return [margins, setMargins] as const;
}
