"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * A choice kept in this browser and shared by every component that reads it:
 * all tabs and both panes of a split view agree, and a reload keeps it.
 */
export function createStoredChoice<T extends string>({
  fallback,
  key,
  parse,
}: {
  fallback: T;
  key: string;
  parse: (value: null | string) => T;
}) {
  const listeners = new Set<() => void>();
  let cached: null | T = null;

  function read() {
    if (cached === null) {
      try {
        cached = parse(window.localStorage.getItem(key));
      } catch {
        cached = fallback;
      }
    }

    return cached;
  }

  function write(next: T) {
    cached = next;

    try {
      window.localStorage.setItem(key, next);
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

  return function useStoredChoice() {
    const value = useSyncExternalStore(subscribe, read, () => fallback);
    const setValue = useCallback((next: T) => write(next), []);

    return [value, setValue] as const;
  };
}
