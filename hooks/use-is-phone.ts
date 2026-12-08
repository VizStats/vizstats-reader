"use client";

import { useSyncExternalStore } from "react";

// Below Tailwind's `sm` breakpoint, where the reader lays itself out for a
// phone. The server renders the larger layout; a phone switches on hydration.
const PHONE_QUERY = "(width < 40rem)";

function subscribe(callback: () => void) {
  const query = window.matchMedia(PHONE_QUERY);

  query.addEventListener("change", callback);

  return () => query.removeEventListener("change", callback);
}

export function useIsPhone() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(PHONE_QUERY).matches,
    () => false,
  );
}
