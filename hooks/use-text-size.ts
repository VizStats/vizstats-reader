"use client";

import { useCallback, useSyncExternalStore } from "react";

import {
  DEFAULT_TEXT_SIZE,
  TEXT_SIZE_STORAGE_KEY,
  parseStoredTextSize,
  snapTextSize,
} from "@/lib/markdown/text-size";

// One text size for every tab and both panes of a split view, kept across
// reloads.
const listeners = new Set<() => void>();
let cachedSize: null | number = null;

function readSize() {
  if (cachedSize === null) {
    try {
      cachedSize = parseStoredTextSize(
        window.localStorage.getItem(TEXT_SIZE_STORAGE_KEY),
      );
    } catch {
      cachedSize = DEFAULT_TEXT_SIZE;
    }
  }

  return cachedSize;
}

function writeSize(size: number) {
  cachedSize = snapTextSize(size);

  try {
    window.localStorage.setItem(TEXT_SIZE_STORAGE_KEY, String(cachedSize));
  } catch {
    // Storage may be full or blocked; the size still holds for this visit.
  }

  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function useTextSize() {
  const size = useSyncExternalStore(
    subscribe,
    readSize,
    () => DEFAULT_TEXT_SIZE,
  );
  const setSize = useCallback((next: number) => writeSize(next), []);

  return [size, setSize] as const;
}
