"use client";

import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { ConvexReactClient } from "convex/react";
import { createContext, useContext, type ReactNode } from "react";

// The cloud is optional twice over: a reader may never sign in, and a build
// without a Convex address (a local checkout, a fork) runs as the fully local
// reader it always was. Everything cloud-shaped asks useCloudAvailable first.
const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
const convex = convexUrl ? new ConvexReactClient(convexUrl) : null;

const CloudAvailableContext = createContext(false);

export function useCloudAvailable() {
  return useContext(CloudAvailableContext);
}

export function CloudProvider({ children }: { children: ReactNode }) {
  if (!convex) {
    return children;
  }

  return (
    <CloudAvailableContext.Provider value={true}>
      <ConvexAuthProvider client={convex}>{children}</ConvexAuthProvider>
    </CloudAvailableContext.Provider>
  );
}
