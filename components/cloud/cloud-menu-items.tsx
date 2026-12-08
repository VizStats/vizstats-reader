"use client";

import { CloudCheck, CloudOff, CloudUpload } from "lucide-react";

import { useCloud } from "@/components/cloud/cloud-layer";
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import type { LoadedFile } from "@/lib/markdown/types";

/** A document's place in the cloud, in its ⋮ menu. */
export function CloudMenuItems({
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

  const isLinked =
    Boolean(file.cloud) && file.cloud?.owner === cloud.viewer?.id;

  return (
    <>
      <DropdownMenuSeparator />
      {isLinked ? (
        <>
          <DropdownMenuItem disabled>
            <CloudCheck aria-hidden="true" />
            In the cloud · edits sync
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => cloud.removeTab(tabId)}>
            <CloudOff aria-hidden="true" />
            Remove from cloud…
          </DropdownMenuItem>
        </>
      ) : (
        <DropdownMenuItem onClick={() => cloud.saveTab(tabId)}>
          <CloudUpload aria-hidden="true" />
          {cloud.isSignedIn ? "Save to cloud" : "Sign in and save to cloud"}
        </DropdownMenuItem>
      )}
    </>
  );
}
