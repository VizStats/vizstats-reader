import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const documentKind = v.union(
  v.literal("markdown"),
  v.literal("pdf"),
  v.literal("screenplay"),
  v.literal("text"),
);

export const documentSource = v.union(v.literal("file"), v.literal("paste"));

export default defineSchema({
  ...authTables,

  // A document someone chose to keep in the cloud. Its text lives in file
  // storage rather than on the row, so a long file never meets the row size
  // limit; a PDF keeps its original file there too. `version` rises with
  // every saved edit, so two devices can tell whose copy is newer.
  documents: defineTable({
    contentId: v.id("_storage"),
    kind: documentKind,
    lastModified: v.number(),
    name: v.string(),
    originalId: v.optional(v.id("_storage")),
    pageCount: v.optional(v.number()),
    size: v.number(),
    source: documentSource,
    updatedAt: v.number(),
    userId: v.id("users"),
    version: v.number(),
  })
    .index("by_user_and_updated", ["userId", "updatedAt"])
    // Which document holds a stored file, so an upload is only ever taken,
    // or thrown away, while no document holds it.
    .index("by_content", ["contentId"])
    .index("by_original", ["originalId"]),
});
