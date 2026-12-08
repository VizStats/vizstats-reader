"use client";

import { AlertCircle, HardDrive, LoaderCircle, Trash2 } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import type { ReaderPersistenceStatus } from "@/hooks/use-reader-session";
import { cn } from "@/lib/utils";

/**
 * Where this browser keeps the open documents, at the foot of the ⋮ menu:
 * whether they are saved, and a way to clear them. The confirmation is its
 * own dialog (ClearSessionDialog), outside the menu that closes under it.
 */
export function StorageMenuItems({
  onClear,
  status,
}: {
  onClear: () => void;
  status: ReaderPersistenceStatus;
}) {
  if (status === "unavailable") {
    return null;
  }

  const isBusy = status === "restoring" || status === "saving";
  const isError = status === "error";
  const statusLabel =
    status === "restoring"
      ? "Restoring your session…"
      : status === "saving"
        ? "Saving to this browser…"
        : status === "error"
          ? "Autosave paused"
          : "Saved to this browser";
  const StatusIcon = isBusy ? LoaderCircle : isError ? AlertCircle : HardDrive;

  return (
    <>
      <DropdownMenuSeparator />
      <div className="flex items-center gap-2 px-2 py-1.5 text-xs font-medium text-muted-foreground">
        <StatusIcon
          className={cn(
            "size-3.5 shrink-0",
            isBusy && "animate-spin",
            isError && "text-destructive",
          )}
          aria-hidden="true"
        />
        {statusLabel}
      </div>
      <DropdownMenuItem onClick={onClear} variant="destructive">
        <Trash2 aria-hidden="true" />
        Clear saved documents…
      </DropdownMenuItem>
    </>
  );
}

export function ClearSessionDialog({
  onConfirm,
  onOpenChange,
  open,
}: {
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
}) {
  return (
    <AlertDialog onOpenChange={onOpenChange} open={open}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Clear saved documents?</AlertDialogTitle>
          <AlertDialogDescription>
            This removes every tab saved in this browser and starts a new, empty
            session. Documents open right now will be closed. This can&rsquo;t
            be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
            variant="destructive"
          >
            Clear documents
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
