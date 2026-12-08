"use client";

import { useCallback, useSyncExternalStore } from "react";

// Whether the sidebar beside a document is open, kept in this browser so a
// reload, a new tab or another document finds it as it was left.
const STORAGE_KEY = "markdown-reader:sidebar-open";

const listeners = new Set<() => void>();
let cachedOpen: boolean | null = null;

function readOpen() {
  if (cachedOpen === null) {
    try {
      cachedOpen = window.localStorage.getItem(STORAGE_KEY) !== "false";
    } catch {
      cachedOpen = true;
    }
  }

  return cachedOpen;
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function useSidebarOpen() {
  const isOpen = useSyncExternalStore(subscribe, readOpen, () => true);

  const setOpen = useCallback((open: boolean) => {
    cachedOpen = open;

    try {
      window.localStorage.setItem(STORAGE_KEY, String(open));
    } catch {
      // Storage may be full or blocked; the choice still holds for this visit.
    }

    listeners.forEach((listener) => listener());
  }, []);

  return [isOpen, setOpen] as const;
}
