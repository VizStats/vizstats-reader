"use client";

import { createStoredChoice } from "@/hooks/create-stored-choice";
import {
  DEFAULT_PAGE_MARGINS,
  PAGE_MARGINS_STORAGE_KEY,
  parseStoredPageMargins,
} from "@/lib/fountain/page-margins";

export const useScreenplayMargins = createStoredChoice({
  fallback: DEFAULT_PAGE_MARGINS,
  key: PAGE_MARGINS_STORAGE_KEY,
  parse: parseStoredPageMargins,
});
