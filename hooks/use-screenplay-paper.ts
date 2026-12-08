"use client";

import { createStoredChoice } from "@/hooks/create-stored-choice";
import {
  DEFAULT_PAGE_PAPER,
  PAGE_PAPER_STORAGE_KEY,
  parseStoredPagePaper,
} from "@/lib/fountain/page-paper";

export const useScreenplayPaper = createStoredChoice({
  fallback: DEFAULT_PAGE_PAPER,
  key: PAGE_PAPER_STORAGE_KEY,
  parse: parseStoredPagePaper,
});
