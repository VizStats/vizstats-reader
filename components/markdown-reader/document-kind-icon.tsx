import {
  Clapperboard,
  FileCode,
  FileSearch,
  FileSpreadsheet,
  FileTerminal,
  FileText,
} from "lucide-react";

import type { LoadedFile } from "@/lib/markdown/types";
import { getTextFormat } from "@/lib/text/format";

type IconKind = "code" | "log" | "pdf" | "screenplay" | "table" | "text";

function getIconKind(file: LoadedFile | null): IconKind {
  if (file?.kind === "screenplay" || file?.kind === "pdf") {
    return file.kind;
  }

  if (file?.kind === "text") {
    const format = getTextFormat(file.name);

    if (format.kind === "table") {
      return "table";
    }

    if (format.kind === "code") {
      return format.language === "log" ? "log" : "code";
    }
  }

  return "text";
}

// One icon per kind of document, the same in the tab strip and the sidebar.
export function DocumentKindIcon({
  className,
  file,
}: {
  className?: string;
  file: LoadedFile | null;
}) {
  const props = { "aria-hidden": true, className };

  switch (getIconKind(file)) {
    case "code":
      return <FileCode {...props} />;
    case "log":
      return <FileTerminal {...props} />;
    case "pdf":
      return <FileSearch {...props} />;
    case "screenplay":
      return <Clapperboard {...props} />;
    case "table":
      return <FileSpreadsheet {...props} />;
    default:
      return <FileText {...props} />;
  }
}
