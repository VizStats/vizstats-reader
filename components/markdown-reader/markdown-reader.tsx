"use client";

import {
  useCallback,
  useMemo,
  useState,
  type ClipboardEvent,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  BookOpen,
  Braces,
  Columns2,
  FileSearch,
  LoaderCircle,
  PanelRightClose,
  Upload,
} from "lucide-react";

import { DocumentImportOverlay } from "@/components/markdown-reader/document-import-overlay";
import { PasteMarkdownDialog } from "@/components/markdown-reader/paste-dialog";
import { ReadAloudToolbar } from "@/components/markdown-reader/read-aloud-toolbar";
import { ReaderTabs } from "@/components/markdown-reader/reader-tabs";
import { ScreenplayPrint } from "@/components/markdown-reader/screenplay-preview";
import {
  CopySourceButton,
  DocumentActionsMenu,
  EditPreviewButton,
  RemoveDocumentButton,
} from "@/components/markdown-reader/reader-view-controls";
import { PhoneDock } from "@/components/markdown-reader/phone-dock";
import { AccountButton } from "@/components/cloud/account-button";
import { CloudLayer, useCloud } from "@/components/cloud/cloud-layer";
import { CloudMenuItems } from "@/components/cloud/cloud-menu-items";
import { ReaderStorageMenu } from "@/components/markdown-reader/reader-storage-menu";
import { TextSizeControl } from "@/components/markdown-reader/text-size-control";
import { ModeToggle } from "@/components/mode-toggle";
import {
  canEditInPreview,
  SingleReaderView,
  SplitReaderView,
} from "@/components/markdown-reader/reader-views";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useIsPhone } from "@/hooks/use-is-phone";
import { useMarkdownFiles } from "@/hooks/use-markdown-files";
import { useReadAloud, type ReadAloudScript } from "@/hooks/use-read-aloud";
import { useReadAloudShortcuts } from "@/hooks/use-read-aloud-shortcuts";
import { useReaderSession } from "@/hooks/use-reader-session";
import { useReaderTabModel } from "@/hooks/use-reader-tab-model";
import { useTextSize } from "@/hooks/use-text-size";
import { toggleLineFlag } from "@/lib/fountain/flags";
import {
  createReaderTab,
  getReaderViewForValue,
  isEditablePasteTarget,
  normalizeDocumentName,
} from "@/lib/markdown/document";
import {
  createTabGroupForTab,
  moveTabToGroup,
  pruneEmptyTabGroups,
  reorderTabGroups,
  ungroupTabs,
  updateTabGroup,
} from "@/lib/markdown/tab-groups";
import type { ReaderTabGroup } from "@/lib/markdown/types";
import { cn } from "@/lib/utils";

// The view switch in the dock: one soft track, the chosen item lifted.
// On a phone the dock's controls step down a size, so the two pills take
// less of the page they float over.
const DOCK_SEGMENTS =
  "h-7 shrink-0 rounded-full bg-muted p-[3px] group-data-horizontal/tabs:h-7 sm:h-8 sm:group-data-horizontal/tabs:h-8";
const DOCK_BUTTONS = "max-sm:[&_[data-slot=button]]:size-7";
const DOCK_SEGMENT =
  "h-full rounded-full px-2 sm:px-2.5 data-active:shadow-sm dark:data-active:border-transparent dark:data-active:bg-accent";

export function MarkdownReader() {
  const [isPasteDialogOpen, setIsPasteDialogOpen] = useState(false);
  const {
    clearReaderSession,
    commitReaderState,
    getCurrentReaderState,
    persistenceStatus,
    readerState,
    reorderTabs,
    updateTab,
  } = useReaderSession();

  const activeTab = useMemo(
    () =>
      readerState.tabs.find((tab) => tab.id === readerState.activeTabId) ??
      readerState.tabs[0]!,
    [readerState.activeTabId, readerState.tabs],
  );
  const {
    cancelImport,
    downloadDocument,
    handleDragEnter,
    handleDragLeave,
    handleDragOver,
    handleDrop,
    inputRef,
    importProgress,
    isDragging,
    loadMarkdownText,
    openFilePicker,
    openFiles,
  } = useMarkdownFiles({
    activeTab,
    commitReaderState,
    getCurrentReaderState,
    updateTab,
  });
  const file = activeTab.file;
  const documentView = activeTab.view;
  const canUseSplitView = readerState.tabs.length >= 2;
  const [splitTabId, setSplitTabId] = useState<null | string>(null);
  const [editingTabIds, setEditingTabIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const setTabEditing = useCallback((tabId: string, isEditing: boolean) => {
    setEditingTabIds((currentTabIds) => {
      if (currentTabIds.has(tabId) === isEditing) {
        return currentTabIds;
      }

      const nextTabIds = new Set(currentTabIds);

      if (isEditing) {
        nextTabIds.add(tabId);
      } else {
        nextTabIds.delete(tabId);
      }

      return nextTabIds;
    });
  }, []);
  const splitTab = useMemo(() => {
    if (!splitTabId) {
      return null;
    }

    return (
      readerState.tabs.find(
        (tab) => tab.id === splitTabId && tab.id !== activeTab.id,
      ) ??
      readerState.tabs.find((tab) => tab.id !== activeTab.id) ??
      null
    );
  }, [activeTab.id, readerState.tabs, splitTabId]);
  // Lifted here (instead of inside the toolbar) so playback survives tab
  // switches — MarkdownReader stays mounted while the toolbar remounts per tab.
  const reader = useReadAloud();
  const isPhone = useIsPhone();
  const [textSize] = useTextSize();
  const activeModel = useReaderTabModel(activeTab, reader.tableRead);
  // A screenplay's speakers and cast, for the table read.
  const activeFile = activeTab.file;
  const activeTabId = activeTab.id;
  const { castGenders, readAloudFlagLines, readAloudFlags, readAloudSpeakers } =
    activeModel;
  const readAloudScript = useMemo<ReadAloudScript | undefined>(
    () =>
      activeFile?.kind === "screenplay"
        ? {
            castKey: activeFile.name,
            flags: readAloudFlags,
            genders: castGenders,
            onToggleFlag: (index) => {
              const line = readAloudFlagLines[index];

              if (line != null) {
                toggleTabFlag(activeTabId, line);
              }
            },
            speakers: readAloudSpeakers,
          }
        : undefined,
    // toggleTabFlag reads the session's latest state when called.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      activeFile,
      activeTabId,
      castGenders,
      readAloudFlagLines,
      readAloudFlags,
      readAloudSpeakers,
    ],
  );

  useReadAloudShortcuts({
    activeTabId: activeTab.id,
    breaks: activeModel.readAloudBreaks,
    chunks: activeModel.readAloudChunks,
    reader,
    script: readAloudScript,
  });

  function editTabContent(tabId: string, content: string) {
    if (reader.sourceTabId === tabId) {
      reader.stop();
    }

    const size = new Blob([content]).size;
    const currentState = getCurrentReaderState();

    commitReaderState({
      ...currentState,
      tabs: currentState.tabs.map((tab) => {
        if (tab.id !== tabId || !tab.file || tab.file.kind === "pdf") {
          return tab;
        }

        return {
          ...tab,
          activeHeadingId: null,
          error: null,
          file: {
            ...tab.file,
            content,
            lastModified: Date.now(),
            size,
          },
        };
      }),
    });
  }

  // Flags a line while the script is read aloud. Unlike an edit, it keeps the
  // read going and the outline where it is: a flag is a note, so the spoken
  // passages stay the same.
  function toggleTabFlag(tabId: string, line: number) {
    const currentState = getCurrentReaderState();

    commitReaderState({
      ...currentState,
      tabs: currentState.tabs.map((tab) => {
        if (tab.id !== tabId || tab.file?.kind !== "screenplay") {
          return tab;
        }

        const content = toggleLineFlag(tab.file.content, line);

        return {
          ...tab,
          file: {
            ...tab.file,
            content,
            lastModified: Date.now(),
            size: new Blob([content]).size,
          },
        };
      }),
    });
  }

  function resetReader() {
    if (reader.sourceTabId === activeTab.id) {
      reader.stop();
    }

    setTabEditing(activeTab.id, false);

    updateTab(
      activeTab.id,
      {
        activeHeadingId: null,
        error: null,
        file: null,
        view: "preview",
      },
      { persistImmediately: true },
    );
  }

  function createNewTab() {
    const currentState = getCurrentReaderState();
    const nextTab = createReaderTab();

    commitReaderState(
      {
        ...currentState,
        activeTabId: nextTab.id,
        tabs: [...currentState.tabs, nextTab],
      },
      { persistImmediately: true },
    );
  }

  function renameDocument(tabId: string, name: string) {
    const tab = getCurrentReaderState().tabs.find(
      (candidate) => candidate.id === tabId,
    );
    const nextName = tab?.file
      ? normalizeDocumentName(name, tab.file.kind)
      : null;

    if (!nextName || !tab?.file || tab.file.name === nextName) {
      return;
    }

    updateTab(
      tabId,
      {
        file: {
          ...tab.file,
          name: nextName,
        },
      },
      { persistImmediately: true },
    );
  }

  function createTabGroup(tabId: string) {
    const currentState = getCurrentReaderState();
    const nextState = createTabGroupForTab(currentState, tabId);

    if (nextState !== currentState) {
      commitReaderState(nextState, { persistImmediately: true });
    }
  }

  function moveTabIntoGroup(tabId: string, groupId: null | string) {
    const currentState = getCurrentReaderState();
    const nextState = moveTabToGroup(currentState, tabId, groupId);

    if (nextState !== currentState) {
      commitReaderState(nextState, { persistImmediately: true });
    }
  }

  function reorderGroups(
    movedGroupId: string,
    targetGroupId: string,
    placement: "after" | "before",
  ) {
    const currentState = getCurrentReaderState();
    const nextState = reorderTabGroups(
      currentState,
      movedGroupId,
      targetGroupId,
      placement,
    );

    if (nextState !== currentState) {
      commitReaderState(nextState, { persistImmediately: true });
    }
  }

  function changeTabGroup(
    groupId: string,
    updates: Partial<Pick<ReaderTabGroup, "collapsed" | "color" | "name">>,
  ) {
    const currentState = getCurrentReaderState();
    const nextState = updateTabGroup(currentState, groupId, updates);

    if (nextState !== currentState) {
      commitReaderState(nextState, { persistImmediately: true });
    }
  }

  function toggleTabGroup(groupId: string) {
    const group = getCurrentReaderState().groups.find(
      (candidate) => candidate.id === groupId,
    );

    if (group) {
      changeTabGroup(groupId, { collapsed: !group.collapsed });
    }
  }

  function removeTabGroup(groupId: string) {
    const currentState = getCurrentReaderState();
    const nextState = ungroupTabs(currentState, groupId);

    if (nextState !== currentState) {
      commitReaderState(nextState, { persistImmediately: true });
    }
  }

  async function handleClearReaderSession() {
    reader.stop();
    setSplitTabId(null);
    setEditingTabIds(new Set());
    await clearReaderSession();
  }

  function toggleSplitView() {
    if (splitTab) {
      setSplitTabId(null);
      return;
    }

    setSplitTabId(
      readerState.tabs.find((tab) => tab.id !== activeTab.id)?.id ?? null,
    );
  }

  function selectTab(tabId: string) {
    const currentState = getCurrentReaderState();

    if (!currentState.tabs.some((tab) => tab.id === tabId)) {
      return;
    }

    commitReaderState(
      {
        ...currentState,
        activeTabId: tabId,
      },
      { persistImmediately: true },
    );
  }

  function closeTab(tabId: string) {
    // Closing the document that is being read should stop its playback.
    if (reader.sourceTabId === tabId) {
      reader.stop();
    }

    setSplitTabId((currentSplitTabId) =>
      currentSplitTabId === tabId ? null : currentSplitTabId,
    );
    setTabEditing(tabId, false);

    const currentState = getCurrentReaderState();
    const closedIndex = currentState.tabs.findIndex((tab) => tab.id === tabId);

    if (closedIndex === -1) {
      return;
    }

    const nextTabs = currentState.tabs.filter((tab) => tab.id !== tabId);

    if (nextTabs.length === 0) {
      const nextTab = createReaderTab();

      commitReaderState(
        {
          ...currentState,
          activeTabId: nextTab.id,
          groups: [],
          tabs: [nextTab],
        },
        { persistImmediately: true },
      );
      return;
    }

    const activeTabStillExists = nextTabs.some(
      (tab) => tab.id === currentState.activeTabId,
    );
    const fallbackTab =
      nextTabs[Math.min(Math.max(closedIndex, 0), nextTabs.length - 1)] ??
      nextTabs[0]!;

    commitReaderState(
      pruneEmptyTabGroups({
        ...currentState,
        activeTabId:
          tabId === currentState.activeTabId || !activeTabStillExists
            ? fallbackTab.id
            : currentState.activeTabId,
        tabs: nextTabs,
      }),
      { persistImmediately: true },
    );
  }

  function handlePaste(event: ClipboardEvent<HTMLElement>) {
    if (event.defaultPrevented || isEditablePasteTarget(event.target)) {
      return;
    }

    const pastedText = event.clipboardData.getData("text/plain");

    if (!pastedText) {
      return;
    }

    event.preventDefault();
    loadMarkdownText(pastedText, activeTab.id);
  }

  // Every control of an open document floats in one pill at the foot of the
  // canvas, as in Studio's Drive reader: read aloud first, then the view and
  // the document's actions. A phone folds both into round buttons in the
  // corner (PhoneDock), each opening its own pill.
  const readAloudToolbar = (className: string) => (
    <ReadAloudToolbar
      activeTabId={activeTab.id}
      breaks={activeModel.readAloudBreaks}
      chunks={activeModel.readAloudChunks}
      script={readAloudScript}
      className={className}
      onSelectSourceTab={selectTab}
      reader={reader}
      sections={activeModel.readAloudSections}
    />
  );
  const documentActions = file ? (
    <>
      {canUseSplitView ? (
        <Button
          aria-label={splitTab ? "Close split view" : "Open split view"}
          aria-pressed={Boolean(splitTab)}
          className="hidden shrink-0 rounded-full lg:inline-flex"
          onClick={toggleSplitView}
          size="icon-sm"
          title={splitTab ? "Close split view" : "Split view"}
          type="button"
          variant={splitTab ? "secondary" : "ghost"}
        >
          {splitTab ? (
            <PanelRightClose aria-hidden="true" />
          ) : (
            <Columns2 aria-hidden="true" />
          )}
        </Button>
      ) : null}

      <div
        className={cn(
          "flex shrink-0 items-center gap-1",
          splitTab && "lg:hidden",
        )}
      >
        <TabsList aria-label="Document view" className={DOCK_SEGMENTS}>
          <TabsTrigger
            aria-label="Preview"
            className={DOCK_SEGMENT}
            value="preview"
          >
            <BookOpen aria-hidden="true" />
            <span className="hidden xl:inline">Preview</span>
          </TabsTrigger>
          {file.kind === "pdf" ? (
            <TabsTrigger
              aria-label="Original PDF"
              className={DOCK_SEGMENT}
              value="original"
            >
              <FileSearch aria-hidden="true" />
              <span className="hidden xl:inline">Original</span>
            </TabsTrigger>
          ) : (
            <TabsTrigger
              aria-label="Source"
              className={DOCK_SEGMENT}
              value="source"
            >
              <Braces aria-hidden="true" />
              <span className="hidden xl:inline">Source</span>
            </TabsTrigger>
          )}
        </TabsList>

        {!splitTab && canEditInPreview(file) && documentView === "preview" ? (
          <EditPreviewButton
            isEditing={editingTabIds.has(activeTab.id)}
            onEditingChange={(isEditing) =>
              setTabEditing(activeTab.id, isEditing)
            }
          />
        ) : null}
      </div>

      {/* Text size and Copy stay in reach in both Preview and Source (a
          PDF's original pages have their own zoom), followed by the
          seldom-used actions menu and Remove document at the end of the
          pill so their positions never shift. */}
      <div className="flex shrink-0 items-center gap-1">
        {file.kind === "pdf" && documentView === "original" ? null : (
          <TextSizeControl />
        )}
        {!splitTab && file.kind !== "pdf" ? (
          <CopySourceButton content={file.content} />
        ) : null}
        <DocumentActionsMenu
          kind={file.kind}
          onDownload={downloadDocument}
          onOpenFile={openFilePicker}
          onPaste={() => setIsPasteDialogOpen(true)}
        >
          <CloudMenuItems file={file} tabId={activeTab.id} />
        </DocumentActionsMenu>
        <RemoveDocumentButton onRemove={resetReader} />
      </div>
    </>
  ) : null;
  // Storage and theme live in the dock on every screen, leaving the tab strip
  // to the tabs and Sign in; signed in, the theme moves to the account menu.
  // Nothing is saved, and nothing can be cleared, until a tab holds a
  // document.
  const storageMenu = readerState.tabs.some((tab) => tab.file) ? (
    <ReaderStorageMenu
      className="size-8 rounded-full"
      onClearSession={handleClearReaderSession}
      status={persistenceStatus}
    />
  ) : null;
  const appControls = (
    <>
      {storageMenu}
      <DockThemeToggle />
    </>
  );
  const dock = isPhone ? (
    <PhoneDock
      actions={documentActions}
      // On a phone Sign in joins them, above the document's own actions.
      appControls={
        <>
          <AccountButton placement="dock" />
          {appControls}
        </>
      }
      canReadAloud={Boolean(file) && activeModel.readAloudChunks.length > 0}
      isReading={
        reader.sourceTabId === activeTab.id &&
        (reader.status === "playing" || reader.status === "loading")
      }
      readAloud={readAloudToolbar(
        cn(
          "overlay-surface flex w-[calc(100vw_-_1.5rem)] max-w-md min-w-0",
          DOCK_BUTTONS,
        ),
      )}
    />
  ) : (
    <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center px-3">
      {file ? (
        <div className="overlay-surface pointer-events-auto flex w-[min(100%,58rem)] max-w-full items-center gap-1 rounded-full p-1.5">
          {readAloudToolbar("flex min-w-0 flex-1")}

          <span
            aria-hidden="true"
            className="mx-1 h-5 w-px shrink-0 bg-foreground/10"
          />

          {documentActions}

          <span
            aria-hidden="true"
            className="mx-1 h-5 w-px shrink-0 bg-foreground/10"
          />

          <div className="flex shrink-0 items-center gap-1">{appControls}</div>
        </div>
      ) : (
        <EmptyDock storageMenu={storageMenu} />
      )}
    </div>
  );

  return (
    <CloudLayer
      commitReaderState={commitReaderState}
      getCurrentReaderState={getCurrentReaderState}
      readerState={readerState}
    >
      {/* The visible height (dvh), not 100vh: Safari's 100vh is the height
          with its toolbars hidden, which pushes the dock off the bottom
          while they show. */}
      <main
        className="core-app-shell flex h-dvh flex-col overflow-hidden text-foreground"
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onPaste={handlePaste}
        // Every document view sizes its text from this one scale.
        style={{ "--reader-text-scale": textSize } as CSSProperties}
      >
        {isDragging ? (
          <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-background/70 p-6 backdrop-blur-sm">
            <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-[#58D1E2] bg-[#58D1E2]/12 px-10 py-8 text-center text-[#03444A] shadow-lg dark:text-[#58D1E2]">
              <Upload className="size-8" aria-hidden="true" />
              <p className="text-base font-semibold">Drop files to open</p>
              <p className="text-sm text-muted-foreground">
                Each file opens in its own tab
              </p>
            </div>
          </div>
        ) : null}

        <Tabs
          className="flex min-h-0 flex-1 flex-col gap-0"
          onValueChange={(value) => {
            if (value !== "preview") {
              setTabEditing(activeTab.id, false);
            }

            updateTab(activeTab.id, {
              view: getReaderViewForValue(value, file),
            });
          }}
          value={documentView}
        >
          {/* The tab strip sits on the page; the open tab runs into the canvas
              under it. */}
          <div className="shrink-0">
            <ReaderTabs
              activeTabId={readerState.activeTabId}
              groups={readerState.groups}
              onCloseTab={closeTab}
              onCreateTabGroup={createTabGroup}
              onMoveTabToGroup={moveTabIntoGroup}
              onNewTab={createNewTab}
              onReorderTab={reorderTabs}
              onReorderTabGroup={reorderGroups}
              onRenameTab={renameDocument}
              onSelectTab={selectTab}
              onToggleTabGroup={toggleTabGroup}
              onUngroupTabs={removeTabGroup}
              onUpdateTabGroup={changeTabGroup}
              persistenceStatus={persistenceStatus}
              showAccount={!isPhone}
              tabs={readerState.tabs}
            />
          </div>

          <input
            ref={inputRef}
            className="sr-only"
            disabled={Boolean(importProgress)}
            multiple
            onChange={(event) => {
              const files = event.currentTarget.files;

              if (files && files.length > 0) {
                void openFiles(Array.from(files));
              }
            }}
            type="file"
          />

          {/* The canvas: a soft grey panel inset in the window that the
              document lies on, with the dock floating over its foot. A phone
              gives it the whole width, with no window margin around it. */}
          <div className="relative flex min-h-0 flex-1 overflow-hidden bg-canvas sm:mx-2 sm:mb-2 sm:rounded-2xl">
            {persistenceStatus === "restoring" ? (
              <SessionRestoring />
            ) : splitTab ? (
              <>
                <SplitReaderView
                  activeTabId={activeTab.id}
                  className="hidden lg:flex"
                  editingTabIds={editingTabIds}
                  onEditingChange={setTabEditing}
                  onSelectSplitTab={setSplitTabId}
                  onSourceChange={editTabContent}
                  primaryTab={activeTab}
                  reader={reader}
                  secondaryTab={splitTab}
                  tabs={readerState.tabs}
                  updateTab={updateTab}
                />
                {dock}
                <SingleReaderView
                  activeModel={activeModel}
                  activeTab={activeTab}
                  className="flex lg:hidden"
                  handlePaste={handlePaste}
                  isEditing={false}
                  isDragging={isDragging}
                  onChooseFile={openFilePicker}
                  onOpenPaste={() => setIsPasteDialogOpen(true)}
                  onSourceChange={editTabContent}
                  reader={reader}
                  updateTab={updateTab}
                />
              </>
            ) : (
              <SingleReaderView
                activeModel={activeModel}
                activeTab={activeTab}
                className="flex"
                dock={dock}
                handlePaste={handlePaste}
                isEditing={editingTabIds.has(activeTab.id)}
                isDragging={isDragging}
                onChooseFile={openFilePicker}
                onOpenPaste={() => setIsPasteDialogOpen(true)}
                onSourceChange={editTabContent}
                reader={reader}
                updateTab={updateTab}
              />
            )}
          </div>
        </Tabs>

        {importProgress ? (
          <DocumentImportOverlay
            onCancel={cancelImport}
            progress={importProgress}
          />
        ) : null}

        {file?.kind === "screenplay" ? (
          <ScreenplayPrint content={file.content} name={file.name} />
        ) : null}

        <PasteMarkdownDialog
          onImport={(text) => loadMarkdownText(text, activeTab.id)}
          onOpenChange={setIsPasteDialogOpen}
          open={isPasteDialogOpen}
        />
      </main>
    </CloudLayer>
  );
}

// The dock's theme button, which gives way to the account menu's theme choice
// once someone signs in.
function DockThemeToggle() {
  const cloud = useCloud();

  return cloud?.isSignedIn ? null : (
    <ModeToggle className="size-8 rounded-full" />
  );
}

// With no document open the dock keeps only storage, with the theme beside
// it when signed out. The theme never stands alone on the opening page.
function EmptyDock({ storageMenu }: { storageMenu: ReactNode }) {
  if (!storageMenu) {
    return null;
  }

  return (
    <div className="overlay-surface pointer-events-auto flex items-center gap-1 rounded-full p-1.5">
      {storageMenu}
      <DockThemeToggle />
    </div>
  );
}

// Shown until the saved session loads, so a reload never flashes the empty
// "Open a document" state. The message fades in only if loading is slow.
function SessionRestoring() {
  return (
    <div
      aria-busy="true"
      className="flex flex-1 items-center justify-center"
      role="status"
    >
      <div className="flex animate-in items-center gap-2 text-sm text-muted-foreground delay-300 duration-300 fade-in fill-mode-both">
        <LoaderCircle
          aria-hidden="true"
          className="size-4 animate-spin motion-reduce:animate-none"
        />
        Opening your documents…
      </div>
    </div>
  );
}
