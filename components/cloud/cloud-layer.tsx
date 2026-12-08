"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { useConvex, useConvexAuth, useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import { CloudDocumentsDialog } from "@/components/cloud/cloud-documents-dialog";
import {
  SignInDialog,
  type SignInRequest,
} from "@/components/cloud/sign-in-dialog";
import { useCloudAvailable } from "@/components/cloud/cloud-provider";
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
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import {
  fingerprintDocument,
  hasUnsyncedChanges,
  type CloudLink,
} from "@/lib/cloud/link";
import { createLoadedReaderTab } from "@/lib/markdown/document";
import type { LoadedFile, ReaderState } from "@/lib/markdown/types";

// A tab to save once Google hands the reader back after signing in.
const PENDING_SAVE_KEY = "markdown-reader:pending-cloud-save";
// Edits reach the cloud once typing pauses for this long.
const SYNC_DELAY_MS = 1500;

export type CloudViewer = {
  email: null | string;
  id: string;
  image: null | string;
  name: null | string;
};

type CloudContextValue = {
  isSignedIn: boolean;
  isLoading: boolean;
  openLibrary: () => void;
  removeTab: (tabId: string) => void;
  saveTab: (tabId: string) => void;
  signIn: () => void;
  signOut: () => void;
  viewer: CloudViewer | null;
};

const CloudContext = createContext<CloudContextValue | null>(null);

/** The cloud's actions, or null when this build has no cloud. */
export function useCloud() {
  return useContext(CloudContext);
}

type CloudLayerProps = {
  children: ReactNode;
  commitReaderState: (
    nextState: ReaderState,
    options?: { persistImmediately?: boolean },
  ) => void;
  getCurrentReaderState: () => ReaderState;
  readerState: ReaderState;
};

export function CloudLayer(props: CloudLayerProps) {
  const isAvailable = useCloudAvailable();

  return isAvailable ? <ConnectedCloudLayer {...props} /> : props.children;
}

function errorMessage(error: unknown, fallback: string) {
  return error instanceof ConvexError && typeof error.data === "string"
    ? error.data
    : fallback;
}

function ConnectedCloudLayer({
  children,
  commitReaderState,
  getCurrentReaderState,
  readerState,
}: CloudLayerProps) {
  const convex = useConvex();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { signIn, signOut } = useAuthActions();
  const viewer = useQuery(
    api.documents.viewer,
    isAuthenticated ? {} : "skip",
  ) as CloudViewer | null | undefined;
  const remoteDocuments = useQuery(
    api.documents.list,
    isAuthenticated ? {} : "skip",
  );
  const generateUploadUrl = useMutation(api.documents.generateUploadUrl);
  const createDocument = useMutation(api.documents.create);
  const updateDocument = useMutation(api.documents.update);
  const removeDocument = useMutation(api.documents.remove);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [signInRequest, setSignInRequest] = useState<
    null | (SignInRequest & { tabId?: string })
  >(null);
  const [pendingRemoval, setPendingRemoval] = useState<null | {
    id: string;
    name: string;
  }>(null);
  const busyRef = useRef(new Set<string>());
  // Documents this device is removing, so their removal is told once.
  const removingRef = useRef(new Set<string>());
  const timersRef = useRef(new Map<string, number>());
  const viewerId = viewer?.id ?? null;

  /** Rewrites one tab's file, if the tab still holds one. */
  const patchTabFile = useCallback(
    (tabId: string, patch: (file: LoadedFile) => LoadedFile) => {
      const state = getCurrentReaderState();

      commitReaderState(
        {
          ...state,
          tabs: state.tabs.map((tab) =>
            tab.id === tabId && tab.file
              ? { ...tab, file: patch(tab.file) }
              : tab,
          ),
        },
        { persistImmediately: true },
      );
    },
    [commitReaderState, getCurrentReaderState],
  );

  const unlinkCloudDocument = useCallback(
    (cloudId: string) => {
      const state = getCurrentReaderState();

      commitReaderState(
        {
          ...state,
          tabs: state.tabs.map((tab) => {
            if (tab.file?.cloud?.id !== cloudId) {
              return tab;
            }

            const { cloud: _cloud, ...file } = tab.file;

            void _cloud;

            return { ...tab, file: file as LoadedFile };
          }),
        },
        { persistImmediately: true },
      );
    },
    [commitReaderState, getCurrentReaderState],
  );

  const upload = useCallback(
    async (blob: Blob) => {
      const url = await generateUploadUrl();
      const response = await fetch(url, {
        body: blob,
        headers: { "Content-Type": blob.type },
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Upload failed.");
      }

      const { storageId } = (await response.json()) as {
        storageId: Id<"_storage">;
      };

      return storageId;
    },
    [generateUploadUrl],
  );

  const createFromFile = useCallback(
    async (file: LoadedFile, name = file.name) => {
      if (!viewerId) {
        throw new Error("Not signed in.");
      }

      const contentId = await upload(
        new Blob([file.content], { type: "text/plain;charset=utf-8" }),
      );
      const originalId =
        file.kind === "pdf"
          ? await upload(
              new Blob([file.originalData], { type: "application/pdf" }),
            )
          : undefined;
      const created = await createDocument({
        contentId,
        kind: file.kind,
        lastModified: file.lastModified,
        name,
        originalId,
        pageCount: file.kind === "pdf" ? file.pageCount : undefined,
        size: file.size,
        source: file.source,
      });

      if (created.status === "refused") {
        throw new Error(created.message);
      }

      const link: CloudLink = {
        hash: fingerprintDocument(name, file.content),
        id: created.id,
        owner: viewerId,
        version: created.version,
      };

      return link;
    },
    [createDocument, upload, viewerId],
  );

  // Saves a document while signed in. One already in this account's cloud
  // is left alone; one linked under another account gets a copy here.
  const saveSignedIn = useCallback(
    (tabId: string) => {
      const file = getCurrentReaderState().tabs.find(
        (tab) => tab.id === tabId,
      )?.file;

      if (
        !file ||
        (file.cloud && file.cloud.owner === viewerId) ||
        busyRef.current.has(tabId)
      ) {
        return;
      }

      busyRef.current.add(tabId);

      const saving = createFromFile(file).then((link) => {
        patchTabFile(tabId, (current) => ({ ...current, cloud: link }));
      });

      toast.promise(saving, {
        error: (error) =>
          errorMessage(error, `Couldn’t save “${file.name}” to the cloud.`),
        loading: `Saving “${file.name}” to the cloud…`,
        success: `“${file.name}” is in the cloud. Open it on any device signed in to this account.`,
      });
      void saving
        .catch(() => undefined)
        .finally(() => busyRef.current.delete(tabId));
    },
    [createFromFile, getCurrentReaderState, patchTabFile, viewerId],
  );

  const saveTab = useCallback(
    (tabId: string) => {
      if (isAuthenticated) {
        saveSignedIn(tabId);
        return;
      }

      // Sign in first; the dialog says why before Google's page opens.
      setSignInRequest({
        documentName: getCurrentReaderState().tabs.find(
          (tab) => tab.id === tabId,
        )?.file?.name,
        tabId,
      });
    },
    [getCurrentReaderState, isAuthenticated, saveSignedIn],
  );

  // Leaves for Google's sign-in. A save that asked for it waits in this tab's
  // session storage for the return.
  const continueSignIn = useCallback(async () => {
    if (signInRequest?.tabId) {
      try {
        window.sessionStorage.setItem(PENDING_SAVE_KEY, signInRequest.tabId);
      } catch {
        // Without session storage the reader signs in; the save is asked again.
      }
    }

    try {
      await signIn("google");
    } catch (error) {
      toast.error(errorMessage(error, "Couldn’t open Google’s sign-in."));
      throw error;
    }
  }, [signIn, signInRequest]);

  // Finish a save that waited for signing in. Auth stays loading while the
  // code from Google is exchanged, so a page that loads signed out means the
  // sign-in was abandoned: forget the save rather than make it at a later,
  // unrelated sign-in.
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      try {
        window.sessionStorage.removeItem(PENDING_SAVE_KEY);
      } catch {
        // Nothing was kept, so nothing is left to forget.
      }

      return;
    }

    if (!isAuthenticated || !viewerId) {
      return;
    }

    let pendingTabId: null | string = null;

    try {
      pendingTabId = window.sessionStorage.getItem(PENDING_SAVE_KEY);
      window.sessionStorage.removeItem(PENDING_SAVE_KEY);
    } catch {
      return;
    }

    if (pendingTabId) {
      saveSignedIn(pendingTabId);
    }
  }, [isAuthenticated, isLoading, saveSignedIn, viewerId]);

  const pushTab = useCallback(
    async (tabId: string) => {
      const tab = getCurrentReaderState().tabs.find(
        (candidate) => candidate.id === tabId,
      );
      const file = tab?.file;
      const link = file?.cloud;

      if (
        !file ||
        !link ||
        link.owner !== viewerId ||
        !hasUnsyncedChanges(file) ||
        busyRef.current.has(tabId)
      ) {
        return;
      }

      busyRef.current.add(tabId);

      try {
        const contentId = await upload(
          new Blob([file.content], { type: "text/plain;charset=utf-8" }),
        );
        const result = await updateDocument({
          baseVersion: link.version,
          contentId,
          id: link.id as Id<"documents">,
          lastModified: file.lastModified,
          name: file.name,
          size: file.size,
        });

        if (result.status === "saved") {
          patchTabFile(tabId, (current) =>
            current.cloud?.id === link.id
              ? {
                  ...current,
                  cloud: {
                    ...link,
                    hash: fingerprintDocument(file.name, file.content),
                    version: result.version,
                  },
                }
              : current,
          );
        } else if (result.status === "missing") {
          unlinkCloudDocument(link.id);
          toast.info(
            `“${file.name}” is no longer in the cloud. It stays open here.`,
          );
        } else if (result.status === "refused") {
          toast.error(result.message);
        } else if (file.kind === "pdf") {
          // A PDF's text never changes here, only its name: try the rename
          // again on the newest version.
          patchTabFile(tabId, (current) =>
            current.cloud?.id === link.id
              ? { ...current, cloud: { ...link, version: result.version } }
              : current,
          );
        } else {
          // Another device saved first. Neither edit is lost: this device's
          // copy goes to the cloud as a document of its own.
          const copyName = `${file.name} (edited on another device)`;
          const copy = await createFromFile(file, copyName);

          patchTabFile(tabId, (current) => ({
            ...current,
            cloud: copy,
            name: copyName,
          }));
          toast.warning(
            `“${file.name}” changed on another device. Your edits here were saved to the cloud as “${copyName}”.`,
          );
        }
      } catch (error) {
        toast.error(
          errorMessage(error, `Couldn’t save edits to “${file.name}”.`),
        );
      } finally {
        busyRef.current.delete(tabId);
      }
    },
    [
      createFromFile,
      getCurrentReaderState,
      patchTabFile,
      unlinkCloudDocument,
      updateDocument,
      upload,
      viewerId,
    ],
  );

  const pullTab = useCallback(
    async (tabId: string, cloudId: string) => {
      if (busyRef.current.has(tabId)) {
        return;
      }

      busyRef.current.add(tabId);

      try {
        const remote = await convex.query(api.documents.get, {
          id: cloudId as Id<"documents">,
        });

        if (!remote?.contentUrl) {
          return;
        }

        const content = await (await fetch(remote.contentUrl)).text();

        patchTabFile(tabId, (current) =>
          current.cloud?.id === cloudId &&
          current.cloud.version < remote.version &&
          !hasUnsyncedChanges(current)
            ? {
                ...current,
                cloud: {
                  ...current.cloud,
                  hash: fingerprintDocument(remote.name, content),
                  version: remote.version,
                },
                content,
                lastModified: remote.lastModified,
                name: remote.name,
                size: remote.size,
              }
            : current,
        );
      } catch {
        // The next change to the list tries again.
      } finally {
        busyRef.current.delete(tabId);
      }
    },
    [convex, patchTabFile],
  );

  // Keep open cloud documents in step with the cloud: send this device's
  // edits once typing pauses, take in another device's when there are none
  // here, and let go of documents removed from the cloud elsewhere.
  useEffect(() => {
    if (!isAuthenticated || !viewerId || remoteDocuments === undefined) {
      return;
    }

    const remoteById = new Map(
      remoteDocuments.map((document) => [document.id as string, document]),
    );
    const timers = timersRef.current;

    for (const tab of readerState.tabs) {
      const link = tab.file?.cloud;

      if (!tab.file || !link || link.owner !== viewerId) {
        continue;
      }

      const remote = remoteById.get(link.id);

      if (!remote) {
        unlinkCloudDocument(link.id);

        if (!removingRef.current.has(link.id)) {
          toast.info(
            `“${tab.file.name}” was removed from the cloud. It stays open here.`,
          );
        }

        continue;
      }

      if (hasUnsyncedChanges(tab.file)) {
        window.clearTimeout(timers.get(tab.id));
        timers.set(
          tab.id,
          window.setTimeout(() => {
            timers.delete(tab.id);
            void pushTab(tab.id);
          }, SYNC_DELAY_MS),
        );
      } else if (remote.version > link.version) {
        void pullTab(tab.id, link.id);
      }
    }
  }, [
    isAuthenticated,
    pullTab,
    pushTab,
    readerState.tabs,
    remoteDocuments,
    unlinkCloudDocument,
    viewerId,
  ]);

  useEffect(() => {
    const timers = timersRef.current;

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const openCloudDocument = useCallback(
    async (cloudId: string) => {
      const state = getCurrentReaderState();
      const openTab = state.tabs.find((tab) => tab.file?.cloud?.id === cloudId);

      if (openTab) {
        commitReaderState({ ...state, activeTabId: openTab.id });
        setIsLibraryOpen(false);
        return;
      }

      if (!viewerId) {
        return;
      }

      const remote = await convex.query(api.documents.get, {
        id: cloudId as Id<"documents">,
      });

      if (!remote?.contentUrl) {
        throw new Error("This document is no longer in the cloud.");
      }

      const content = await (await fetch(remote.contentUrl)).text();
      const cloud: CloudLink = {
        hash: fingerprintDocument(remote.name, content),
        id: remote.id,
        owner: viewerId,
        version: remote.version,
      };
      let file: LoadedFile;

      if (remote.kind === "pdf") {
        if (!remote.originalUrl || !remote.pageCount) {
          throw new Error("This PDF’s original file is missing.");
        }

        file = {
          cloud,
          content,
          kind: "pdf",
          lastModified: remote.lastModified,
          name: remote.name,
          originalData: await (await fetch(remote.originalUrl)).arrayBuffer(),
          pageCount: remote.pageCount,
          size: remote.size,
          source: "file",
        };
      } else if (remote.kind === "markdown") {
        file = {
          cloud,
          content,
          kind: "markdown",
          lastModified: remote.lastModified,
          name: remote.name,
          size: remote.size,
          source: remote.source,
        };
      } else {
        file = {
          cloud,
          content,
          kind: remote.kind,
          lastModified: remote.lastModified,
          name: remote.name,
          size: remote.size,
          source: "file",
        };
      }

      const current = getCurrentReaderState();
      const activeIsEmpty =
        current.tabs.find((tab) => tab.id === current.activeTabId)?.file ==
        null;

      if (activeIsEmpty) {
        commitReaderState(
          {
            ...current,
            tabs: current.tabs.map((tab) =>
              tab.id === current.activeTabId
                ? {
                    ...tab,
                    activeHeadingId: null,
                    error: null,
                    file,
                    view: "preview" as const,
                  }
                : tab,
            ),
          },
          { persistImmediately: true },
        );
      } else {
        const tab = createLoadedReaderTab(file);

        commitReaderState(
          {
            ...current,
            activeTabId: tab.id,
            tabs: [...current.tabs, tab],
          },
          { persistImmediately: true },
        );
      }

      setIsLibraryOpen(false);
    },
    [commitReaderState, convex, getCurrentReaderState, viewerId],
  );

  const removeTab = useCallback(
    (tabId: string) => {
      const file = getCurrentReaderState().tabs.find(
        (tab) => tab.id === tabId,
      )?.file;

      if (file?.cloud) {
        setPendingRemoval({ id: file.cloud.id, name: file.name });
      }
    },
    [getCurrentReaderState],
  );

  const confirmRemoval = useCallback(() => {
    if (!pendingRemoval) {
      return;
    }

    const { id, name } = pendingRemoval;

    setPendingRemoval(null);
    removingRef.current.add(id);

    const removing = removeDocument({ id: id as Id<"documents"> })
      .then(() => unlinkCloudDocument(id))
      .finally(() => removingRef.current.delete(id));

    toast.promise(removing, {
      error: (error) => errorMessage(error, `Couldn’t remove “${name}”.`),
      loading: `Removing “${name}” from the cloud…`,
      success: `“${name}” was removed from the cloud.`,
    });
  }, [pendingRemoval, removeDocument, unlinkCloudDocument]);

  const value = useMemo<CloudContextValue>(
    () => ({
      isLoading,
      isSignedIn: isAuthenticated,
      openLibrary: () => setIsLibraryOpen(true),
      removeTab,
      saveTab,
      signIn: () => setSignInRequest({}),
      signOut: () => void signOut(),
      viewer: viewer ?? null,
    }),
    [isAuthenticated, isLoading, removeTab, saveTab, signOut, viewer],
  );

  return (
    <CloudContext.Provider value={value}>
      {children}

      <CloudDocumentsDialog
        documents={remoteDocuments}
        onOpenChange={setIsLibraryOpen}
        onOpenDocument={openCloudDocument}
        onRemoveDocument={(document) =>
          setPendingRemoval({ id: document.id, name: document.name })
        }
        open={isLibraryOpen}
        openIds={
          new Set(
            readerState.tabs.flatMap((tab) =>
              tab.file?.cloud ? [tab.file.cloud.id] : [],
            ),
          )
        }
      />

      <SignInDialog
        onContinue={continueSignIn}
        onOpenChange={(open) => {
          if (!open) {
            setSignInRequest(null);
          }
        }}
        request={signInRequest}
      />

      <AlertDialog
        onOpenChange={(open) => {
          if (!open) {
            setPendingRemoval(null);
          }
        }}
        open={pendingRemoval !== null}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove from the cloud?</AlertDialogTitle>
            <AlertDialogDescription>
              “{pendingRemoval?.name}” will be deleted from the cloud for every
              device. Tabs that have it open keep their own copy. This
              can&rsquo;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmRemoval} variant="destructive">
              Remove from cloud
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </CloudContext.Provider>
  );
}
