"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Check,
  ClipboardPaste,
  Copy,
  Download,
  EllipsisVertical,
  FileText,
  FileX,
  PencilLine,
  Printer,
  Proportions,
  Upload,
} from "lucide-react";
import { toast } from "sonner";

import { ResizablePage } from "@/components/markdown-reader/resizable-page";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useScreenplayMargins } from "@/hooks/use-screenplay-margins";
import { useScreenplayPaper } from "@/hooks/use-screenplay-paper";
import { rememberReadableSelection } from "@/lib/markdown/speech";
import type { LoadedFile } from "@/lib/markdown/types";
import { cn } from "@/lib/utils";

export function EditPreviewButton({
  compact = false,
  isEditing,
  onEditingChange,
}: {
  compact?: boolean;
  isEditing: boolean;
  onEditingChange: (isEditing: boolean) => void;
}) {
  const label = isEditing ? "Done editing preview" : "Edit preview";

  return (
    <Button
      aria-label={label}
      aria-pressed={isEditing}
      className="shrink-0 rounded-full"
      onClick={() => onEditingChange(!isEditing)}
      size={compact ? "icon-xs" : "icon-sm"}
      title={label}
      type="button"
      variant={isEditing ? "default" : "ghost"}
    >
      {isEditing ? (
        <Check aria-hidden="true" />
      ) : (
        <PencilLine aria-hidden="true" />
      )}
    </Button>
  );
}

export function CopySourceButton({ content }: { content: string }) {
  const [copied, setCopied] = useState(false);
  const resetTimerRef = useRef<null | number>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const label = copied ? "Copied" : "Copy source";

  return (
    <Button
      aria-label={label}
      className="shrink-0 rounded-full"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(content);
        } catch {
          toast.error("Could not copy to the clipboard.");
          return;
        }

        setCopied(true);

        if (resetTimerRef.current !== null) {
          window.clearTimeout(resetTimerRef.current);
        }

        resetTimerRef.current = window.setTimeout(() => {
          setCopied(false);
          resetTimerRef.current = null;
        }, 2000);
      }}
      size="icon-sm"
      title={label}
      type="button"
      variant="ghost"
    >
      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
    </Button>
  );
}

// A setting in a menu, drawn as a switch rather than a check mark, so it
// reads as on or off. The switch is a picture: the whole row is the control.
function MenuToggle({
  checked,
  icon,
  label,
  onCheckedChange,
}: {
  checked: boolean;
  icon: ReactNode;
  label: string;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <DropdownMenuCheckboxItem
      checked={checked}
      className="group/toggle pr-2 [&_[data-slot=dropdown-menu-checkbox-item-indicator]]:hidden"
      onCheckedChange={onCheckedChange}
    >
      {icon}
      {label}
      <span
        aria-hidden="true"
        className="ml-auto flex h-[18px] w-8 shrink-0 items-center rounded-full bg-input p-px transition-colors group-data-checked/toggle:bg-primary dark:bg-input/80 dark:group-data-checked/toggle:bg-primary"
      >
        <span className="size-4 rounded-full bg-background shadow-xs transition-transform group-data-checked/toggle:translate-x-[14px] dark:bg-foreground dark:group-data-checked/toggle:bg-primary-foreground" />
      </span>
    </DropdownMenuCheckboxItem>
  );
}

// Document actions used now and then, kept behind one button so the toolbar
// shows only what is used all the time.
export function DocumentActionsMenu({
  children,
  kind,
  onDownload,
  onOpenFile,
  onPaste,
}: {
  // More items at the foot of the menu, such as the document's cloud copy.
  children?: ReactNode;
  kind: LoadedFile["kind"];
  onDownload: () => void;
  onOpenFile: () => void;
  onPaste: () => void;
}) {
  const [margins, setMargins] = useScreenplayMargins();
  const [paper, setPaper] = useScreenplayPaper();
  const downloadLabel =
    kind === "pdf"
      ? "Export text as .md"
      : kind === "screenplay"
        ? "Download .fountain"
        : kind === "text"
          ? "Download file"
          : "Download .md";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            aria-label="More document actions"
            className="shrink-0 rounded-full"
            size="icon-sm"
            title="More"
            type="button"
            variant="ghost"
          />
        }
      >
        <EllipsisVertical aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-48">
        <DropdownMenuItem onClick={onOpenFile}>
          <Upload aria-hidden="true" />
          Open file…
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onPaste}>
          <ClipboardPaste aria-hidden="true" />
          Paste Markdown…
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onDownload}>
          <Download aria-hidden="true" />
          {downloadLabel}
        </DropdownMenuItem>
        {kind === "screenplay" ? (
          <>
            <DropdownMenuItem onClick={() => window.print()}>
              <Printer aria-hidden="true" />
              Print or save as PDF…
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {/* On screen only: printing always keeps the printed margins
                and white paper. */}
            <MenuToggle
              checked={margins === "print"}
              icon={<Proportions aria-hidden="true" />}
              label="Print margins"
              onCheckedChange={(checked) =>
                setMargins(checked ? "print" : "tight")
              }
            />
            <MenuToggle
              checked={paper === "white"}
              icon={<FileText aria-hidden="true" />}
              label="White pages"
              onCheckedChange={(checked) =>
                setPaper(checked ? "white" : "theme")
              }
            />
          </>
        ) : null}
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function RemoveDocumentButton({ onRemove }: { onRemove: () => void }) {
  return (
    <Button
      aria-label="Remove document"
      className="shrink-0 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive dark:hover:bg-destructive/20"
      onClick={onRemove}
      size="icon-sm"
      title="Remove document"
      type="button"
      variant="ghost"
    >
      <FileX aria-hidden="true" />
    </Button>
  );
}

export function SourceView({
  content,
  label = "Editable markdown source",
  onChange,
  resizable = false,
}: {
  content: string;
  label?: string;
  onChange: (content: string) => void;
  // Markdown and text sources share their page's width, set by its edges;
  // a screenplay's source keeps the fixed width its pages do.
  resizable?: boolean;
}) {
  const sheet = (
    <div
      className={cn(
        "h-full overflow-hidden rounded-t-3xl bg-paper shadow-paper",
        !resizable && "mx-auto max-w-4xl",
      )}
    >
      <textarea
        aria-label={label}
        className="h-full min-h-full w-full resize-none overflow-auto bg-transparent px-5 pt-6 pb-24 font-mono text-[length:calc(0.75rem*var(--reader-text-scale,1))] leading-relaxed text-foreground caret-[#03444A] outline-none selection:bg-[#58D1E2]/30 placeholder:text-muted-foreground dark:caret-[#58D1E2] sm:px-10 sm:pt-10 sm:pb-28"
        data-readable-root="source"
        onChange={(event) => onChange(event.currentTarget.value)}
        onSelect={(event) => {
          const textarea = event.currentTarget;

          rememberReadableSelection(
            textarea.value.slice(
              textarea.selectionStart,
              textarea.selectionEnd,
            ),
          );
        }}
        spellCheck={false}
        value={content}
      />
    </div>
  );

  return (
    // The source lies on paper too, running off the canvas's foot so it
    // scrolls under the dock.
    <div className="h-full px-3 pt-3 sm:px-6 sm:pt-6">
      {resizable ? <ResizablePage fillHeight>{sheet}</ResizablePage> : sheet}
    </div>
  );
}
