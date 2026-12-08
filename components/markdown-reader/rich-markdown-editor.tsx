"use client";

import { forwardRef, lazy, Suspense, type ReactNode } from "react";
import type { MDXEditorMethods } from "@mdxeditor/editor";

import type { InitializedMarkdownEditorProps } from "@/components/markdown-reader/initialized-markdown-editor";

let editorModule: null | Promise<
  typeof import("@/components/markdown-reader/initialized-markdown-editor")
> = null;

/**
 * Fetches the rich editor's code, once. Called while a Markdown document is
 * read, so switching to the editor doesn't wait on the download.
 */
export function preloadRichMarkdownEditor() {
  editorModule ??= import(
    "@/components/markdown-reader/initialized-markdown-editor"
  ).catch((error: unknown) => {
    // A failed download is tried again the next time it's needed.
    editorModule = null;
    throw error;
  });

  return editorModule;
}

const ClientMarkdownEditor = lazy(preloadRichMarkdownEditor);

export type RichMarkdownEditorProps = Omit<
  InitializedMarkdownEditorProps,
  "editorRef"
> & {
  /** Shown until the editor's code has arrived. */
  fallback: ReactNode;
};

export const RichMarkdownEditor = forwardRef<
  MDXEditorMethods,
  RichMarkdownEditorProps
>(({ fallback, ...props }, ref) => (
  <Suspense fallback={fallback}>
    <ClientMarkdownEditor {...props} editorRef={ref} />
  </Suspense>
));

RichMarkdownEditor.displayName = "RichMarkdownEditor";
