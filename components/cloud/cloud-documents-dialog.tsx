"use client";

import { formatDistanceToNow } from "date-fns";
import { CloudOff, LoaderCircle, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { DocumentKindIcon } from "@/components/markdown-reader/document-kind-icon";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatBytes } from "@/lib/markdown/document";
import type { LoadedFile } from "@/lib/markdown/types";
import { cn } from "@/lib/utils";

export type CloudDocumentSummary = {
  id: string;
  kind: LoadedFile["kind"];
  name: string;
  size: number;
  updatedAt: number;
};

/** The documents kept in the cloud, to open on this device. */
export function CloudDocumentsDialog({
  documents,
  onOpenChange,
  onOpenDocument,
  onRemoveDocument,
  open,
  openIds,
}: {
  documents: CloudDocumentSummary[] | undefined;
  onOpenChange: (open: boolean) => void;
  onOpenDocument: (id: string) => Promise<void>;
  onRemoveDocument: (document: CloudDocumentSummary) => void;
  open: boolean;
  openIds: ReadonlySet<string>;
}) {
  const [openingId, setOpeningId] = useState<null | string>(null);

  async function openDocument(document: CloudDocumentSummary) {
    setOpeningId(document.id);

    try {
      await onOpenDocument(document.id);
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : `Couldn’t open “${document.name}”.`,
      );
    } finally {
      setOpeningId(null);
    }
  }

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="gap-3 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Cloud documents</DialogTitle>
          <DialogDescription>
            Documents you saved to the cloud. Open one to read or edit it on
            this device; edits save back for every device.
          </DialogDescription>
        </DialogHeader>

        {documents === undefined ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            Loading…
          </div>
        ) : documents.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
            <CloudOff
              aria-hidden="true"
              className="size-6 text-muted-foreground"
            />
            <p className="text-sm font-medium">Nothing in the cloud yet</p>
            <p className="text-sm text-muted-foreground">
              Open a document, then choose Save to cloud from its ⋮ menu.
            </p>
          </div>
        ) : (
          <ul className="-mx-2 max-h-[60vh] overflow-y-auto">
            {documents.map((document) => {
              const isOpen = openIds.has(document.id);
              const isOpening = openingId === document.id;

              return (
                <li
                  className="group flex items-center gap-1 rounded-xl pr-1 hover:bg-foreground/[0.04]"
                  key={document.id}
                >
                  <button
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-2 py-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60"
                    disabled={openingId !== null}
                    onClick={() => void openDocument(document)}
                    type="button"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                      {isOpening ? (
                        <LoaderCircle
                          aria-hidden="true"
                          className="size-4 animate-spin"
                        />
                      ) : (
                        <DocumentKindIcon
                          className="size-4"
                          file={
                            {
                              kind: document.kind,
                              name: document.name,
                            } as LoadedFile
                          }
                        />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {document.name}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {isOpen ? "Open in a tab · " : ""}
                        {formatBytes(document.size)} · updated{" "}
                        {formatDistanceToNow(document.updatedAt, {
                          addSuffix: true,
                        })}
                      </span>
                    </span>
                  </button>
                  <Button
                    aria-label={`Remove ${document.name} from the cloud`}
                    className={cn(
                      "shrink-0 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive",
                      "opacity-100 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100",
                    )}
                    onClick={() => onRemoveDocument(document)}
                    size="icon-sm"
                    title="Remove from cloud"
                    type="button"
                    variant="ghost"
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
