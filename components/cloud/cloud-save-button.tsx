"use client";

import { CloudCheck, CloudOff, CloudUpload } from "lucide-react";

import { useCloud } from "@/components/cloud/cloud-layer";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { hasUnsyncedChanges } from "@/lib/cloud/link";
import type { LoadedFile } from "@/lib/markdown/types";

/**
 * The document's place in the cloud, in the dock. Not yet saved, it saves
 * the document (signing in first when needed); saved, it shows the cloud
 * copy is in step and offers to take it out. Nothing shows in a build
 * without a cloud.
 */
export function CloudSaveButton({
  file,
  tabId,
}: {
  file: LoadedFile;
  tabId: string;
}) {
  const cloud = useCloud();

  if (!cloud || cloud.isLoading) {
    return null;
  }

  // A copy saved under another account is not this account's to sync.
  const isLinked =
    Boolean(file.cloud) && file.cloud?.owner === cloud.viewer?.id;

  if (!isLinked) {
    const label = cloud.isSignedIn
      ? "Save to cloud"
      : "Sign in and save to cloud";

    return (
      <Button
        aria-label={label}
        className="shrink-0 rounded-full"
        onClick={() => cloud.saveTab(tabId)}
        size="icon-sm"
        title={label}
        type="button"
        variant="ghost"
      >
        <CloudUpload aria-hidden="true" />
      </Button>
    );
  }

  const status = hasUnsyncedChanges(file)
    ? "Saving edits to the cloud…"
    : "In the cloud · edits sync";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            aria-label={status}
            className="shrink-0 rounded-full text-primary"
            size="icon-sm"
            title={status}
            type="button"
            variant="ghost"
          />
        }
      >
        <CloudCheck aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-52">
        <div className="flex items-center gap-2 px-2 py-1.5 text-xs font-medium text-muted-foreground">
          <CloudCheck aria-hidden="true" className="size-3.5 shrink-0" />
          {status}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => cloud.removeTab(tabId)}>
          <CloudOff aria-hidden="true" />
          Remove from cloud…
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
