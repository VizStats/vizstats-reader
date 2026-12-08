"use client";

import { useEffect, useRef, useState } from "react";
import type { MDXEditorMethods } from "@mdxeditor/editor";
import { LoaderCircle, TriangleAlert } from "lucide-react";

import { MarkdownPreview } from "@/components/markdown-reader/markdown-preview";
import {
  preloadRichMarkdownEditor,
  RichMarkdownEditor,
} from "@/components/markdown-reader/rich-markdown-editor";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function EditableMarkdownPreview({
  activeSentence = null,
  activeSourceLine = null,
  content,
  isEditing,
  onActiveHeadingChange,
  onChange,
}: {
  activeSentence?: string | null;
  activeSourceLine?: number | null;
  content: string;
  isEditing: boolean;
  onActiveHeadingChange: (headingId: string) => void;
  onChange: (content: string) => void;
}) {
  const editorRef = useRef<MDXEditorMethods>(null);
  const [editorError, setEditorError] = useState<null | string>(null);

  useEffect(() => {
    if (!isEditing || !editorRef.current) {
      return;
    }

    if (editorRef.current.getMarkdown() !== content) {
      editorRef.current.setMarkdown(content);
    }
  }, [content, isEditing]);

  // Fetch the editor's code once the reader is idle, so the first switch to
  // it is quick. A failed fetch is ignored here: it's tried again on the
  // switch itself.
  useEffect(() => {
    if (isEditing) {
      return;
    }

    const preload = () => void preloadRichMarkdownEditor().catch(() => {});

    // Safari has no requestIdleCallback; a short delay stands in for it.
    const onIdle = window.requestIdleCallback as
      | typeof window.requestIdleCallback
      | undefined;

    if (onIdle) {
      const handle = window.requestIdleCallback(preload, { timeout: 4000 });

      return () => window.cancelIdleCallback(handle);
    }

    const handle = window.setTimeout(preload, 1500);

    return () => window.clearTimeout(handle);
  }, [isEditing]);

  const preview = (
    <MarkdownPreview
      activeSentence={activeSentence}
      activeSourceLine={activeSourceLine}
      content={content}
      onActiveHeadingChange={onActiveHeadingChange}
    />
  );

  if (!isEditing) {
    return preview;
  }

  return (
    <div className="space-y-3">
      {editorError ? (
        <Alert variant="destructive">
          <TriangleAlert aria-hidden="true" />
          <AlertTitle>This document needs Source view</AlertTitle>
          <AlertDescription>
            The rich editor cannot safely represent part of this Markdown. Your
            document is unchanged; use Source view for unsupported HTML or MDX.
          </AlertDescription>
        </Alert>
      ) : null}

      {!editorError ? (
        <RichMarkdownEditor
          // Until the editor arrives, the document stays as it was.
          fallback={
            <div aria-busy="true">
              {/* Holds the toolbar's place, so the toolbar arrives where
                  this note was. */}
              <div
                className="reader-editor-opening sticky top-0 z-20 mb-4 flex items-center gap-2 px-3 text-sm text-muted-foreground"
                role="status"
              >
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin"
                />
                Opening the editor…
              </div>
              {preview}
            </div>
          }
          markdown={content}
          onChange={(markdown, initialMarkdownNormalize) => {
            if (!initialMarkdownNormalize) {
              onChange(markdown);
            }
          }}
          onError={({ error }) => {
            // MDXEditor can report an import error while its plugin tree is
            // rendering. Defer our state update to avoid a render-phase React
            // update, then unmount the editor so unsupported constructs cannot
            // be normalized away by a later rich-text edit.
            window.setTimeout(() => setEditorError(error), 0);
          }}
          ref={editorRef}
        />
      ) : null}
    </div>
  );
}
