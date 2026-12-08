"use client";

import {
  Cloud,
  Laptop,
  LoaderCircle,
  Smartphone,
  type LucideIcon,
} from "lucide-react";
import { type CSSProperties, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** Why someone is signing in: to save a document, or from the header. */
export type SignInRequest = { documentName?: string };

/**
 * Says what signing in is for before handing over to Google, so the move to
 * Google's page is expected rather than sudden.
 */
export function SignInDialog({
  onContinue,
  onOpenChange,
  request,
}: {
  onContinue: () => Promise<void>;
  onOpenChange: (open: boolean) => void;
  request: null | SignInRequest;
}) {
  const [isContinuing, setIsContinuing] = useState(false);
  const documentName = request?.documentName;

  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) {
          setIsContinuing(false);
        }

        onOpenChange(open);
      }}
      open={request !== null}
    >
      {/* A sheet of paper like the opening card, and a little larger, so it
          sits over that card rather than beside it. */}
      <DialogContent className="justify-items-center gap-0 bg-paper px-6 pt-10 pb-8 text-center shadow-paper sm:max-w-lg sm:px-12 sm:pt-14 sm:pb-12">
        <SyncPicture />

        <DialogHeader className="mt-6 items-center gap-2 sm:mt-7">
          <DialogTitle className="text-xl leading-tight font-semibold tracking-tight sm:text-2xl">
            Sign in to VizStats Reader
          </DialogTitle>
          <DialogDescription className="max-w-sm text-[13px] text-pretty sm:text-sm">
            {documentName
              ? `Save “${documentName}” to the cloud and open it on any device signed in to your account.`
              : "Keep documents in the cloud and open them on any device signed in to your account."}
          </DialogDescription>
        </DialogHeader>

        <Button
          className="mt-7 h-11 w-full max-w-xs gap-2.5 rounded-full text-sm sm:mt-8"
          disabled={isContinuing}
          onClick={async () => {
            setIsContinuing(true);

            try {
              await onContinue();
            } catch {
              setIsContinuing(false);
            }
          }}
          type="button"
          variant="secondary"
        >
          {isContinuing ? (
            <LoaderCircle aria-hidden="true" className="animate-spin" />
          ) : (
            <GoogleMark />
          )}
          {isContinuing ? "Opening Google…" : "Continue with Google"}
        </Button>

        <p className="mt-4 text-[11px] text-muted-foreground sm:text-xs">
          Only documents you save to the cloud leave this browser.
        </p>
      </DialogContent>
    </Dialog>
  );
}

// A document page, drawn like the opening card's, carried by the cloud
// between a computer and a phone.
function SyncPicture() {
  return (
    <div aria-hidden="true" className="flex items-center gap-3 sm:gap-4">
      <DeviceMark glyph={Laptop} />
      <span className="w-6 border-t-2 border-dashed border-foreground/15 sm:w-9" />
      <div
        className="relative h-[5.5rem] w-[4.4rem] drop-shadow-[0_6px_10px_oklch(0_0_0/0.08)] dark:drop-shadow-[0_6px_12px_oklch(0_0_0/0.35)]"
        style={{ "--tint": "oklch(0.64 0.11 215)" } as CSSProperties}
      >
        <svg
          className="absolute inset-0 size-full overflow-visible"
          viewBox="0 0 48 60"
        >
          <path
            className="file-fan-sheet"
            d="M10 0H31L48 17V50A10 10 0 0 1 38 60H10A10 10 0 0 1 0 50V10A10 10 0 0 1 10 0Z"
          />
          <path className="file-fan-fold" d="M31 0V9A8 8 0 0 0 39 17H48Z" />
        </svg>
        <Cloud
          className="absolute top-[40%] left-1/2 size-7 -translate-x-1/2 text-(--tint)"
          strokeWidth={2.25}
        />
      </div>
      <span className="w-6 border-t-2 border-dashed border-foreground/15 sm:w-9" />
      <DeviceMark glyph={Smartphone} />
    </div>
  );
}

function DeviceMark({ glyph: Glyph }: { glyph: LucideIcon }) {
  return (
    <span className="grid size-11 place-items-center rounded-full bg-foreground/5 text-muted-foreground sm:size-12">
      <Glyph className="size-5" strokeWidth={1.75} />
    </span>
  );
}

// Google's "G", as its sign-in buttons show it.
function GoogleMark() {
  return (
    <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.1V7.06H2.18A11 11 0 0 0 1 12c0 1.77.43 3.45 1.18 4.94l3.66-2.84z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.96 10.96 0 0 0 12 1 11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
        fill="#EA4335"
      />
    </svg>
  );
}
