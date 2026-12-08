import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";

import type { Doc, Id } from "./_generated/dataModel";
import {
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { documentKind, documentSource } from "./schema";

// The same ceilings the reader holds a file to when it opens: a text file up
// to 5 MB, a PDF up to 25 MB (its extracted text may be as long).
const MAX_TEXT_BYTES = 5 * 1024 * 1024;
const MAX_PDF_BYTES = 25 * 1024 * 1024;
const MAX_DOCUMENTS_PER_USER = 500;
const MAX_NAME_LENGTH = 200;

async function requireUserId(ctx: MutationCtx | QueryCtx) {
  const userId = await getAuthUserId(ctx);

  if (!userId) {
    throw new ConvexError("Sign in to keep documents in the cloud.");
  }

  return userId;
}

async function getOwnDocument(
  ctx: MutationCtx | QueryCtx,
  userId: Id<"users">,
  id: Id<"documents">,
) {
  const document = await ctx.db.get(id);

  return document && document.userId === userId ? document : null;
}

function cleanName(name: string) {
  return name.trim().replace(/\s+/g, " ").slice(0, MAX_NAME_LENGTH);
}

async function isInUse(ctx: MutationCtx, storageId: Id<"_storage">) {
  const asContent = await ctx.db
    .query("documents")
    .withIndex("by_content", (q) => q.eq("contentId", storageId))
    .first();

  if (asContent) {
    return true;
  }

  const asOriginal = await ctx.db
    .query("documents")
    .withIndex("by_original", (q) => q.eq("originalId", storageId))
    .first();

  return asOriginal !== null;
}

/**
 * Why a fresh upload cannot be kept, or null when it can. A file some
 * document already holds is never taken, so no one can claim another
 * person's file by its id.
 */
async function uploadProblem(
  ctx: MutationCtx,
  storageId: Id<"_storage">,
  maxBytes: number,
) {
  const file = await ctx.db.system.get(storageId);

  if (!file || (await isInUse(ctx, storageId))) {
    return "The upload did not arrive. Try again.";
  }

  if (file.size > maxBytes) {
    return `This file is over the ${Math.round(maxBytes / 1024 / 1024)} MB limit.`;
  }

  return null;
}

/**
 * Throws away uploads that were not kept. A refused save returns rather than
 * throws, because a mutation that throws undoes its own writes, these
 * deletions with them. A file a document holds is never deleted here.
 */
async function discardUploads(
  ctx: MutationCtx,
  storageIds: Array<Id<"_storage"> | undefined>,
) {
  for (const storageId of storageIds) {
    if (
      storageId &&
      (await ctx.db.system.get(storageId)) &&
      !(await isInUse(ctx, storageId))
    ) {
      await ctx.storage.delete(storageId);
    }
  }
}

function summarize(document: Doc<"documents">) {
  return {
    id: document._id,
    kind: document.kind,
    lastModified: document.lastModified,
    name: document.name,
    pageCount: document.pageCount,
    size: document.size,
    updatedAt: document.updatedAt,
    version: document.version,
  };
}

/** The signed-in person, for the account menu; null when signed out. */
export const viewer = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);

    if (!userId) {
      return null;
    }

    const user = await ctx.db.get(userId);

    return user
      ? {
          email: user.email ?? null,
          id: user._id,
          image: user.image ?? null,
          name: user.name ?? null,
        }
      : null;
  },
});

/** Where the next file goes: a one-time upload address. */
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireUserId(ctx);

    return await ctx.storage.generateUploadUrl();
  },
});

/** Every document this person keeps in the cloud, newest first. */
export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);

    if (!userId) {
      return [];
    }

    const documents = await ctx.db
      .query("documents")
      .withIndex("by_user_and_updated", (q) => q.eq("userId", userId))
      .order("desc")
      .take(MAX_DOCUMENTS_PER_USER);

    return documents.map(summarize);
  },
});

/** One document with addresses to fetch its text and original file. */
export const get = query({
  args: { id: v.id("documents") },
  handler: async (ctx, { id }) => {
    const userId = await getAuthUserId(ctx);
    const document = userId ? await getOwnDocument(ctx, userId, id) : null;

    if (!document) {
      return null;
    }

    return {
      ...summarize(document),
      contentUrl: await ctx.storage.getUrl(document.contentId),
      originalUrl: document.originalId
        ? await ctx.storage.getUrl(document.originalId)
        : null,
      source: document.source,
    };
  },
});

/** Keeps a document in the cloud for the first time. */
export const create = mutation({
  args: {
    contentId: v.id("_storage"),
    kind: documentKind,
    lastModified: v.number(),
    name: v.string(),
    originalId: v.optional(v.id("_storage")),
    pageCount: v.optional(v.number()),
    size: v.number(),
    source: documentSource,
  },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const refuse = async (message: string) => {
      await discardUploads(ctx, [args.contentId, args.originalId]);

      return { message, status: "refused" as const };
    };
    const existing = await ctx.db
      .query("documents")
      .withIndex("by_user_and_updated", (q) => q.eq("userId", userId))
      .take(MAX_DOCUMENTS_PER_USER);

    if (existing.length >= MAX_DOCUMENTS_PER_USER) {
      return await refuse(
        `The cloud holds up to ${MAX_DOCUMENTS_PER_USER} documents. Remove one to save another.`,
      );
    }

    const isPdf = args.kind === "pdf";

    if (isPdf !== Boolean(args.originalId)) {
      return await refuse("A PDF is saved with its original file.");
    }

    const name = cleanName(args.name);

    if (!name) {
      return await refuse("A document needs a name.");
    }

    const problem =
      (await uploadProblem(
        ctx,
        args.contentId,
        isPdf ? MAX_PDF_BYTES : MAX_TEXT_BYTES,
      )) ??
      (args.originalId
        ? await uploadProblem(ctx, args.originalId, MAX_PDF_BYTES)
        : null);

    if (problem) {
      return await refuse(problem);
    }

    const now = Date.now();
    const id = await ctx.db.insert("documents", {
      contentId: args.contentId,
      kind: args.kind,
      lastModified: args.lastModified,
      name,
      originalId: args.originalId,
      pageCount: isPdf ? args.pageCount : undefined,
      size: args.size,
      source: args.source,
      updatedAt: now,
      userId,
      version: 1,
    });

    return { id, status: "saved" as const, version: 1 };
  },
});

/**
 * Saves an edit. `baseVersion` is the version the edit was made on: when the
 * cloud has moved on since (another device saved first), nothing changes and
 * the caller hears of the conflict, so no one's edit is lost unseen.
 */
export const update = mutation({
  args: {
    baseVersion: v.number(),
    contentId: v.id("_storage"),
    id: v.id("documents"),
    lastModified: v.number(),
    name: v.string(),
    size: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const document = await getOwnDocument(ctx, userId, args.id);

    if (!document) {
      await discardUploads(ctx, [args.contentId]);
      return { status: "missing" as const };
    }

    if (document.version !== args.baseVersion) {
      await discardUploads(ctx, [args.contentId]);
      return { status: "conflict" as const, version: document.version };
    }

    const name = cleanName(args.name);
    const problem = name
      ? await uploadProblem(
          ctx,
          args.contentId,
          document.kind === "pdf" ? MAX_PDF_BYTES : MAX_TEXT_BYTES,
        )
      : "A document needs a name.";

    if (problem) {
      await discardUploads(ctx, [args.contentId]);
      return { message: problem, status: "refused" as const };
    }

    const version = document.version + 1;

    await ctx.db.patch(document._id, {
      contentId: args.contentId,
      lastModified: args.lastModified,
      name,
      size: args.size,
      updatedAt: Date.now(),
      version,
    });
    await ctx.storage.delete(document.contentId);

    return { status: "saved" as const, version };
  },
});

/** Takes a document out of the cloud; copies open on devices stay there. */
export const remove = mutation({
  args: { id: v.id("documents") },
  handler: async (ctx, { id }) => {
    const userId = await requireUserId(ctx);
    const document = await getOwnDocument(ctx, userId, id);

    if (!document) {
      return;
    }

    await ctx.db.delete(document._id);
    await ctx.storage.delete(document.contentId);

    if (document.originalId) {
      await ctx.storage.delete(document.originalId);
    }
  },
});
