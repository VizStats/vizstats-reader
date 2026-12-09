"use client";

import { type ClipboardEvent, type ReactNode } from "react";
import {
  AlertCircle,
  BookOpen,
  Braces,
  ChevronDown,
  FileSearch,
  FileText,
  PanelLeftOpen,
} from "lucide-react";

import { EditableMarkdownPreview } from "@/components/markdown-reader/editable-markdown-preview";
import { FileSummary } from "@/components/markdown-reader/file-summary";
import { Outline } from "@/components/markdown-reader/outline";
import { PdfOriginalView } from "@/components/markdown-reader/pdf-original-view";
import { ResizablePage } from "@/components/markdown-reader/resizable-page";
import { ScreenplayPreview } from "@/components/markdown-reader/screenplay-preview";
import { TextPreview } from "@/components/markdown-reader/text-preview";
import {
  EditPreviewButton,
  SourceView,
} from "@/components/markdown-reader/reader-view-controls";
import { EmptyPreview } from "@/components/markdown-reader/upload-drop-zone";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { ReadAloudController } from "@/hooks/use-read-aloud";
import { useSidebarOpen } from "@/hooks/use-sidebar-open";
import {
  getSpeakingLine,
  getSpeakingSentence,
  useReaderTabModel,
  type ReaderTabModel,
} from "@/hooks/use-reader-tab-model";
import {
  getReaderTabLabel,
  getReaderViewForValue,
} from "@/lib/markdown/document";
import type { LoadedFile, ReaderTab } from "@/lib/markdown/types";
import { cn } from "@/lib/utils";

type UpdateReaderTab = (tabId: string, updates: Partial<ReaderTab>) => void;

// Text the reader sets itself lies on a sheet of paper on the canvas; a
// screenplay draws its own pages. A Markdown or text page's width is the
// reader's to choose (ResizablePage); a screenplay's and a PDF's stay fixed.
function getPageColumnClass(file: LoadedFile) {
  return file.kind === "screenplay"
    ? "mx-auto max-w-4xl"
    : file.kind === "pdf"
      ? "mx-auto max-w-3xl"
      : undefined;
}

function PaperSheet({
  children,
  file,
}: {
  children: ReactNode;
  file: LoadedFile;
}) {
  if (file.kind === "screenplay") {
    return children;
  }

  const sheet = (
    <div className="rounded-3xl bg-paper px-6 py-10 shadow-paper sm:px-12 sm:py-14">
      {children}
    </div>
  );

  return file.kind === "markdown" || file.kind === "text" ? (
    <ResizablePage>{sheet}</ResizablePage>
  ) : (
    sheet
  );
}

export function SingleReaderView({
  activeModel,
  activeTab,
  className,
  dock,
  handlePaste,
  isEditing,
  isDragging,
  onChooseFile,
  onOpenPaste,
  onSourceChange,
  reader,
  updateTab,
}: {
  activeModel: ReaderTabModel;
  activeTab: ReaderTab;
  className?: string;
  dock?: ReactNode;
  handlePaste: (event: ClipboardEvent<HTMLElement>) => void;
  isEditing: boolean;
  isDragging: boolean;
  onChooseFile: () => void;
  onOpenPaste: () => void;
  onSourceChange: (tabId: string, content: string) => void;
  reader: ReadAloudController;
  updateTab: UpdateReaderTab;
}) {
  const file = activeTab.file;
  const [isSidebarOpen, setIsSidebarOpen] = useSidebarOpen();

  return (
    <div className={cn("min-h-0 flex-1 overflow-hidden", className)}>
      {file ? (
        isSidebarOpen ? (
          <aside className="hidden w-72 shrink-0 flex-col overflow-hidden lg:flex xl:w-80">
            <div className="flex flex-col gap-3 p-3 pb-1">
              {activeTab.error ? (
                <Alert variant="destructive">
                  <AlertCircle aria-hidden="true" />
                  <AlertTitle>File not loaded</AlertTitle>
                  <AlertDescription>{activeTab.error}</AlertDescription>
                </Alert>
              ) : null}

              <FileSummary
                file={file}
                onCollapse={() => setIsSidebarOpen(false)}
                stats={activeModel.stats}
              />
            </div>

            {/* A text file has no headings to outline. */}
            {file.kind === "text" ? null : (
              <Outline
                activeHeadingId={activeModel.outlineActiveHeadingId}
                headings={activeModel.headings}
              />
            )}
          </aside>
        ) : (
          <aside className="hidden w-12 shrink-0 justify-center py-3 lg:flex">
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    aria-label="Expand sidebar"
                    aria-expanded="false"
                    className="text-muted-foreground hover:text-foreground"
                    onClick={() => setIsSidebarOpen(true)}
                    size="icon-sm"
                    type="button"
                    variant="ghost"
                  />
                }
              >
                <PanelLeftOpen aria-hidden="true" />
              </TooltipTrigger>
              <TooltipContent side="right">Expand sidebar</TooltipContent>
            </Tooltip>
          </aside>
        )
      ) : null}

      <section className="relative flex min-w-0 flex-1 flex-col overflow-hidden text-card-foreground">
        <TabsContent
          value="preview"
          className="mt-0 min-h-0 flex-1 overflow-hidden"
        >
          {file?.kind === "screenplay" && isEditing ? (
            <ScreenplayEditor
              activeSentence={getSpeakingSentence(reader, activeTab.id)}
              activeSourceLine={getSpeakingLine(
                reader,
                activeTab.id,
                activeModel.readAloudChunkLines,
              )}
              content={file.content}
              onActiveHeadingChange={(headingId) =>
                updateTab(activeTab.id, { activeHeadingId: headingId })
              }
              onChange={(content) => onSourceChange(activeTab.id, content)}
              showLivePreview
            />
          ) : (
            <ScrollArea className="h-full">
              <div
                className={cn(
                  file
                    ? cn(
                        "w-full px-3 pt-3 pb-24 sm:px-6 sm:pt-6 sm:pb-28",
                        getPageColumnClass(file),
                      )
                    : "relative flex min-h-full w-full items-center justify-center p-4 sm:p-6",
                )}
              >
                {file ? null : (
                  <div aria-hidden="true" className="reader-light-beam" />
                )}
                {file ? (
                  <PaperSheet file={file}>
                    <DocumentPreview
                      activeSentence={getSpeakingSentence(reader, activeTab.id)}
                      activeSourceLine={getSpeakingLine(
                        reader,
                        activeTab.id,
                        activeModel.readAloudChunkLines,
                      )}
                      file={file}
                      isEditing={isEditing}
                      key={`${activeTab.id}:${isEditing ? "editing" : "reading"}`}
                      onActiveHeadingChange={(headingId) =>
                        updateTab(activeTab.id, { activeHeadingId: headingId })
                      }
                      onChange={(content) =>
                        onSourceChange(activeTab.id, content)
                      }
                    />
                  </PaperSheet>
                ) : (
                  <div className="relative flex w-full max-w-md flex-col gap-4">
                    {activeTab.error ? (
                      <Alert variant="destructive">
                        <AlertCircle aria-hidden="true" />
                        <AlertTitle>File not loaded</AlertTitle>
                        <AlertDescription>{activeTab.error}</AlertDescription>
                      </Alert>
                    ) : null}
                    <EmptyPreview
                      isDragging={isDragging}
                      onChooseFile={onChooseFile}
                      onPaste={handlePaste}
                      onPasteMarkdown={onOpenPaste}
                    />
                  </div>
                )}
              </div>
            </ScrollArea>
          )}
        </TabsContent>

        {file && file.kind !== "pdf" ? (
          <TabsContent
            value="source"
            className="mt-0 min-h-0 flex-1 overflow-hidden"
          >
            <SourceView
              content={file.content}
              label={getSourceLabel(file)}
              onChange={(content) => onSourceChange(activeTab.id, content)}
              resizable={file.kind !== "screenplay"}
            />
          </TabsContent>
        ) : null}

        {file?.kind === "pdf" ? (
          <TabsContent
            value="original"
            className="mt-0 min-h-0 flex-1 overflow-hidden"
          >
            <PdfOriginalView
              data={file.originalData}
              key={activeTab.id}
              name={file.name}
              pageCount={file.pageCount}
            />
          </TabsContent>
        ) : null}

        {dock}
      </section>
    </div>
  );
}

export function SplitReaderView({
  activeTabId,
  className,
  editingTabIds,
  onEditingChange,
  onSelectSplitTab,
  onSourceChange,
  primaryTab,
  reader,
  secondaryTab,
  tabs,
  updateTab,
}: {
  activeTabId: string;
  className?: string;
  editingTabIds: ReadonlySet<string>;
  onEditingChange: (tabId: string, isEditing: boolean) => void;
  onSelectSplitTab: (tabId: string) => void;
  onSourceChange: (tabId: string, content: string) => void;
  primaryTab: ReaderTab;
  reader: ReadAloudController;
  secondaryTab: ReaderTab;
  tabs: ReaderTab[];
  updateTab: UpdateReaderTab;
}) {
  return (
    <ResizablePanelGroup
      className={cn("min-h-0 flex-1", className)}
      orientation="horizontal"
    >
      <ResizablePanel defaultSize={50} minSize={35}>
        <SplitReaderPane
          isEditing={editingTabIds.has(primaryTab.id)}
          label="Active tab"
          onEditingChange={(isEditing) =>
            onEditingChange(primaryTab.id, isEditing)
          }
          onSourceChange={onSourceChange}
          reader={reader}
          tab={primaryTab}
          updateTab={updateTab}
        />
      </ResizablePanel>
      <ResizableHandle withHandle />
      <ResizablePanel defaultSize={50} minSize={35}>
        <SplitReaderPane
          activeTabId={activeTabId}
          isEditing={editingTabIds.has(secondaryTab.id)}
          label="Second tab"
          onEditingChange={(isEditing) =>
            onEditingChange(secondaryTab.id, isEditing)
          }
          onSelectTab={onSelectSplitTab}
          onSourceChange={onSourceChange}
          reader={reader}
          selectableTabs={tabs}
          tab={secondaryTab}
          updateTab={updateTab}
        />
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}

function SplitReaderPane({
  activeTabId,
  isEditing,
  label,
  onEditingChange,
  onSelectTab,
  onSourceChange,
  reader,
  selectableTabs,
  tab,
  updateTab,
}: {
  activeTabId?: string;
  isEditing: boolean;
  label: string;
  onEditingChange: (isEditing: boolean) => void;
  onSelectTab?: (tabId: string) => void;
  onSourceChange: (tabId: string, content: string) => void;
  reader: ReadAloudController;
  selectableTabs?: ReaderTab[];
  tab: ReaderTab;
  updateTab: UpdateReaderTab;
}) {
  const file = tab.file;
  const model = useReaderTabModel(tab, reader.tableRead);

  return (
    <Tabs
      className="flex h-full min-h-0 flex-col text-card-foreground"
      onValueChange={(value) => {
        if (value !== "preview") {
          onEditingChange(false);
        }

        updateTab(tab.id, { view: getReaderViewForValue(value, file) });
      }}
      value={tab.view}
    >
      <div className="flex h-14 shrink-0 items-center gap-2 px-3">
        <div className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-full bg-paper px-3 shadow-xs">
          <FileText
            className="size-4 shrink-0 text-[#03444A] dark:text-[#58D1E2]"
            aria-hidden="true"
          />
          {selectableTabs && onSelectTab ? (
            <div className="relative flex min-w-0 flex-1 items-center">
              <select
                aria-label="Choose split tab"
                className="w-full min-w-0 cursor-pointer appearance-none truncate bg-transparent pr-5 text-sm font-medium outline-none"
                onChange={(event) => onSelectTab(event.currentTarget.value)}
                value={tab.id}
              >
                {selectableTabs
                  .filter((candidateTab) => candidateTab.id !== activeTabId)
                  .map((candidateTab, index) => (
                    <option
                      className="bg-[Canvas] font-sans text-[CanvasText]"
                      key={candidateTab.id}
                      value={candidateTab.id}
                    >
                      {getReaderTabLabel(candidateTab, index)}
                    </option>
                  ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-0 size-3.5 text-muted-foreground"
                aria-hidden="true"
              />
            </div>
          ) : (
            <span className="min-w-0 flex-1 truncate text-sm font-medium">
              {file?.name ?? getReaderTabLabel(tab, 0)}
            </span>
          )}
        </div>

        {file ? (
          <div className="flex shrink-0 items-center gap-1.5">
            <TabsList
              aria-label={`${label} view`}
              className="h-8 shrink-0 rounded-full bg-paper p-[3px] shadow-xs group-data-horizontal/tabs:h-8"
            >
              <TabsTrigger aria-label="Preview" value="preview">
                <BookOpen aria-hidden="true" />
                <span className="hidden xl:inline">Preview</span>
              </TabsTrigger>
              {file.kind === "pdf" ? (
                <TabsTrigger aria-label="Original PDF" value="original">
                  <FileSearch aria-hidden="true" />
                  <span className="hidden xl:inline">Original</span>
                </TabsTrigger>
              ) : (
                <TabsTrigger aria-label="Source" value="source">
                  <Braces aria-hidden="true" />
                  <span className="hidden xl:inline">Source</span>
                </TabsTrigger>
              )}
            </TabsList>

            {tab.view === "preview" && canEditInPreview(file) ? (
              <EditPreviewButton
                compact
                isEditing={isEditing}
                onEditingChange={onEditingChange}
              />
            ) : null}
          </div>
        ) : null}
      </div>

      {tab.error ? (
        <div className="shrink-0 px-3 pb-3">
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertTitle>File not loaded</AlertTitle>
            <AlertDescription>{tab.error}</AlertDescription>
          </Alert>
        </div>
      ) : null}

      <TabsContent
        value="preview"
        className="mt-0 min-h-0 flex-1 overflow-hidden"
      >
        {file?.kind === "screenplay" && isEditing ? (
          <ScreenplayEditor
            activeSentence={getSpeakingSentence(reader, tab.id)}
            activeSourceLine={getSpeakingLine(
              reader,
              tab.id,
              model.readAloudChunkLines,
            )}
            content={file.content}
            onActiveHeadingChange={(headingId) =>
              updateTab(tab.id, { activeHeadingId: headingId })
            }
            onChange={(content) => onSourceChange(tab.id, content)}
            showLivePreview={false}
          />
        ) : (
          <ScrollArea className="h-full">
            <div
              className={cn(
                file
                  ? cn("w-full px-3 pb-28", getPageColumnClass(file))
                  : "flex min-h-full w-full items-center justify-center p-6",
              )}
            >
              {file ? (
                <PaperSheet file={file}>
                  <DocumentPreview
                    activeSentence={getSpeakingSentence(reader, tab.id)}
                    activeSourceLine={getSpeakingLine(
                      reader,
                      tab.id,
                      model.readAloudChunkLines,
                    )}
                    file={file}
                    isEditing={isEditing}
                    key={`${tab.id}:${isEditing ? "editing" : "reading"}`}
                    onActiveHeadingChange={(headingId) =>
                      updateTab(tab.id, { activeHeadingId: headingId })
                    }
                    onChange={(content) => onSourceChange(tab.id, content)}
                  />
                </PaperSheet>
              ) : (
                <div className="max-w-sm rounded-3xl bg-paper p-6 text-center shadow-paper">
                  <p className="text-sm font-medium">No document in this tab</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Select the tab from the tab strip to open or paste markdown.
                  </p>
                </div>
              )}
            </div>
          </ScrollArea>
        )}
      </TabsContent>

      {file && file.kind !== "pdf" ? (
        <TabsContent
          value="source"
          className="mt-0 min-h-0 flex-1 overflow-hidden"
        >
          <SourceView
            content={file.content}
            label={getSourceLabel(file)}
            onChange={(content) => onSourceChange(tab.id, content)}
            resizable={file.kind !== "screenplay"}
          />
        </TabsContent>
      ) : null}

      {file?.kind === "pdf" ? (
        <TabsContent
          value="original"
          className="mt-0 min-h-0 flex-1 overflow-hidden"
        >
          <PdfOriginalView
            data={file.originalData}
            key={tab.id}
            name={file.name}
            pageCount={file.pageCount}
          />
        </TabsContent>
      ) : null}
    </Tabs>
  );
}

function DocumentPreview({
  activeSentence,
  activeSourceLine,
  file,
  isEditing,
  onActiveHeadingChange,
  onChange,
}: {
  activeSentence: null | string;
  activeSourceLine: null | number;
  file: LoadedFile;
  isEditing: boolean;
  onActiveHeadingChange: (headingId: string) => void;
  onChange: (content: string) => void;
}) {
  if (file.kind === "text") {
    return (
      <TextPreview
        activeSentence={activeSentence}
        activeSourceLine={activeSourceLine}
        content={file.content}
        name={file.name}
        onActiveHeadingChange={onActiveHeadingChange}
      />
    );
  }

  if (file.kind === "screenplay") {
    return (
      <ScreenplayPreview
        activeSentence={activeSentence}
        activeSourceLine={activeSourceLine}
        content={file.content}
        onActiveHeadingChange={onActiveHeadingChange}
      />
    );
  }

  return (
    <EditableMarkdownPreview
      activeSentence={activeSentence}
      activeSourceLine={activeSourceLine}
      content={file.content}
      isEditing={file.kind === "markdown" && isEditing}
      onActiveHeadingChange={onActiveHeadingChange}
      onChange={onChange}
    />
  );
}

// Screenplay editing: the Fountain text, with the formatted screenplay
// updating beside it when there is room.
function ScreenplayEditor({
  activeSentence,
  activeSourceLine,
  content,
  onActiveHeadingChange,
  onChange,
  showLivePreview,
}: {
  activeSentence: null | string;
  activeSourceLine: null | number;
  content: string;
  onActiveHeadingChange: (headingId: string) => void;
  onChange: (content: string) => void;
  showLivePreview: boolean;
}) {
  return (
    <div className="flex h-full min-h-0">
      <div className={cn("min-w-0 flex-1", showLivePreview && "md:pr-1.5")}>
        <SourceView
          content={content}
          label="Editable Fountain screenplay"
          onChange={onChange}
        />
      </div>
      {showLivePreview ? (
        <ScrollArea className="hidden h-full min-w-0 flex-1 md:block">
          <div className="mx-auto w-full max-w-3xl px-3 pt-3 pb-36 sm:px-6 sm:pt-6 sm:pb-28">
            <ScreenplayPreview
              activeSentence={activeSentence}
              activeSourceLine={activeSourceLine}
              content={content}
              onActiveHeadingChange={onActiveHeadingChange}
            />
          </div>
        </ScrollArea>
      ) : null}
    </div>
  );
}

function getSourceLabel(file: LoadedFile) {
  return file.kind === "screenplay"
    ? "Editable Fountain screenplay"
    : file.kind === "text"
      ? `Editable text of ${file.name}`
      : "Editable markdown source";
}

// Markdown and screenplays edit in place; a text file edits in Source, where
// its lines are the whole of it.
export function canEditInPreview(file: LoadedFile) {
  return file.kind === "markdown" || file.kind === "screenplay";
}
