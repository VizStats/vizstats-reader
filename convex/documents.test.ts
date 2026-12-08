// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";

import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

// Vitest's (Vite's) module glob, declared here because Convex typechecks this
// folder without Vite's types.
declare global {
  interface ImportMeta {
    glob(pattern: string): Record<string, () => Promise<unknown>>;
  }
}

const modules = import.meta.glob("./**/*.ts");

const MEGABYTE = 1024 * 1024;

function setup() {
  return convexTest(schema, modules);
}

type TestConvex = ReturnType<typeof setup>;

/** A signed-in person, as Convex Auth names them: "<user id>|<session id>". */
async function signIn(t: TestConvex, name: string) {
  const userId = await t.run((ctx) => ctx.db.insert("users", { name }));

  return {
    as: t.withIdentity({ subject: `${userId}|session-${name}` }),
    userId,
  };
}

async function store(t: TestConvex, contents: string) {
  return await t.run((ctx) => ctx.storage.store(new Blob([contents])));
}

async function exists(t: TestConvex, storageId: Id<"_storage">) {
  return (await t.run((ctx) => ctx.db.system.get(storageId))) !== null;
}

async function createText(
  as: Awaited<ReturnType<typeof signIn>>["as"],
  t: TestConvex,
  contents = "# Field notes",
) {
  const contentId = await store(t, contents);
  const created = await as.mutation(api.documents.create, {
    contentId,
    kind: "markdown",
    lastModified: 1,
    name: "notes.md",
    size: contents.length,
    source: "file",
  });

  if (created.status !== "saved") {
    throw new Error(created.message);
  }

  return { ...created, contentId };
}

describe("signed out", () => {
  it("lists nothing and saves nothing", async () => {
    const t = setup();
    const contentId = await store(t, "text");

    expect(await t.query(api.documents.list, {})).toEqual([]);
    expect(await t.query(api.documents.viewer, {})).toBeNull();
    await expect(
      t.mutation(api.documents.create, {
        contentId,
        kind: "markdown",
        lastModified: 1,
        name: "notes.md",
        size: 4,
        source: "file",
      }),
    ).rejects.toThrow(/Sign in/);
    await expect(
      t.mutation(api.documents.generateUploadUrl, {}),
    ).rejects.toThrow(/Sign in/);
  });
});

describe("one person's documents", () => {
  it("saves a document and lists it, newest first", async () => {
    const t = setup();
    const { as } = await signIn(t, "Ada");

    const first = await createText(as, t);
    const second = await createText(as, t, "# Later");

    expect(first.version).toBe(1);

    const listed = await as.query(api.documents.list, {});

    expect(listed.map((document) => document.id)).toEqual([
      second.id,
      first.id,
    ]);

    const document = await as.query(api.documents.get, { id: first.id });

    expect(document).toMatchObject({
      kind: "markdown",
      name: "notes.md",
      originalUrl: null,
      source: "file",
      version: 1,
    });
    expect(document?.contentUrl).toEqual(expect.any(String));
  });

  it("tidies the name and refuses an empty one", async () => {
    const t = setup();
    const { as } = await signIn(t, "Ada");
    const contentId = await store(t, "text");
    const args = {
      contentId,
      kind: "text" as const,
      lastModified: 1,
      size: 4,
      source: "paste" as const,
    };

    const created = await as.mutation(api.documents.create, {
      ...args,
      name: "  field \n notes.txt ",
    });

    expect(created.status).toBe("saved");
    expect(
      created.status === "saved"
        ? (await as.query(api.documents.get, { id: created.id }))?.name
        : null,
    ).toBe("field notes.txt");

    const unnamed = await store(t, "text");

    expect(
      await as.mutation(api.documents.create, {
        ...args,
        contentId: unnamed,
        name: "   ",
      }),
    ).toEqual({ message: "A document needs a name.", status: "refused" });
    expect(await exists(t, unnamed)).toBe(false);
  });
});

describe("another person", () => {
  it("can neither see, change nor remove the document", async () => {
    const t = setup();
    const ada = await signIn(t, "Ada");
    const ben = await signIn(t, "Ben");
    const saved = await createText(ada.as, t);

    expect(await ben.as.query(api.documents.list, {})).toEqual([]);
    expect(await ben.as.query(api.documents.get, { id: saved.id })).toBeNull();

    const bensUpload = await store(t, "overwritten");
    const result = await ben.as.mutation(api.documents.update, {
      baseVersion: 1,
      contentId: bensUpload,
      id: saved.id,
      lastModified: 2,
      name: "taken.md",
      size: 11,
    });

    expect(result).toEqual({ status: "missing" });
    // Ben's upload is cleaned up; Ada's document is untouched.
    expect(await exists(t, bensUpload)).toBe(false);

    await ben.as.mutation(api.documents.remove, { id: saved.id });

    // Ada's file, passed by its id, is neither taken nor thrown away.
    expect(
      await ben.as.mutation(api.documents.create, {
        contentId: saved.contentId,
        kind: "markdown",
        lastModified: 1,
        name: "mine now.md",
        size: 13,
        source: "file",
      }),
    ).toMatchObject({ status: "refused" });

    const bens = await createText(ben.as, t, "Ben's notes");

    expect(
      await ben.as.mutation(api.documents.update, {
        baseVersion: 1,
        contentId: saved.contentId,
        id: bens.id,
        lastModified: 2,
        name: "notes.md",
        size: 13,
      }),
    ).toMatchObject({ status: "refused" });
    expect(
      await ben.as.mutation(api.documents.update, {
        baseVersion: 7,
        contentId: saved.contentId,
        id: bens.id,
        lastModified: 2,
        name: "notes.md",
        size: 13,
      }),
    ).toEqual({ status: "conflict", version: 1 });

    expect(
      await ada.as.query(api.documents.get, { id: saved.id }),
    ).toMatchObject({ name: "notes.md", version: 1 });
    expect(await exists(t, saved.contentId)).toBe(true);
  });
});

describe("saving an edit", () => {
  it("moves the version on and drops the old text", async () => {
    const t = setup();
    const { as } = await signIn(t, "Ada");
    const saved = await createText(as, t);
    const edit = await store(t, "# Field notes, revised");

    const result = await as.mutation(api.documents.update, {
      baseVersion: 1,
      contentId: edit,
      id: saved.id,
      lastModified: 2,
      name: "notes.md",
      size: 22,
    });

    expect(result).toEqual({ status: "saved", version: 2 });
    expect(await exists(t, saved.contentId)).toBe(false);
    expect(await exists(t, edit)).toBe(true);
    expect(await as.query(api.documents.get, { id: saved.id })).toMatchObject({
      size: 22,
      version: 2,
    });
  });

  it("reports a conflict when another device saved first", async () => {
    const t = setup();
    const { as } = await signIn(t, "Ada");
    const saved = await createText(as, t);
    const update = async (contents: string, baseVersion: number) => {
      const contentId = await store(t, contents);
      const result = await as.mutation(api.documents.update, {
        baseVersion,
        contentId,
        id: saved.id,
        lastModified: 2,
        name: "notes.md",
        size: contents.length,
      });

      return { contentId, result };
    };

    const laptop = await update("laptop edit", 1);
    const phone = await update("phone edit", 1);

    expect(laptop.result).toEqual({ status: "saved", version: 2 });
    expect(phone.result).toEqual({ status: "conflict", version: 2 });
    // The cloud keeps the laptop's edit and drops the phone's late upload.
    expect(await exists(t, laptop.contentId)).toBe(true);
    expect(await exists(t, phone.contentId)).toBe(false);
  });
});

describe("limits", () => {
  it("keeps a PDF with its original, and only a PDF", async () => {
    const t = setup();
    const { as } = await signIn(t, "Ada");
    const contentId = await store(t, "extracted text");
    const originalId = await store(t, "%PDF-1.7");
    const pdf = {
      contentId,
      kind: "pdf" as const,
      lastModified: 1,
      name: "report.pdf",
      pageCount: 3,
      size: 8,
      source: "file" as const,
    };

    expect(await as.mutation(api.documents.create, pdf)).toMatchObject({
      message: "A PDF is saved with its original file.",
      status: "refused",
    });

    const textId = await store(t, "text");
    const strayOriginal = await store(t, "%PDF-1.7");

    expect(
      await as.mutation(api.documents.create, {
        ...pdf,
        contentId: textId,
        kind: "markdown",
        originalId: strayOriginal,
      }),
    ).toMatchObject({ status: "refused" });
    // Both uploads of a refused save are thrown away.
    expect(await exists(t, textId)).toBe(false);
    expect(await exists(t, strayOriginal)).toBe(false);

    const contentAgain = await store(t, "extracted text");
    const created = await as.mutation(api.documents.create, {
      ...pdf,
      contentId: contentAgain,
      originalId,
    });

    if (created.status !== "saved") {
      throw new Error(created.message);
    }

    expect(await as.query(api.documents.get, { id: created.id })).toMatchObject(
      {
        originalUrl: expect.any(String),
        pageCount: 3,
      },
    );
  });

  it("refuses text over 5 MB and removes the upload", async () => {
    const t = setup();
    const { as } = await signIn(t, "Ada");
    const contentId = await store(t, "a".repeat(5 * MEGABYTE + 1));

    expect(
      await as.mutation(api.documents.create, {
        contentId,
        kind: "markdown",
        lastModified: 1,
        name: "huge.md",
        size: 5 * MEGABYTE + 1,
        source: "file",
      }),
    ).toEqual({
      message: "This file is over the 5 MB limit.",
      status: "refused",
    });
    expect(await exists(t, contentId)).toBe(false);
  });

  it("holds 500 documents to a person", async () => {
    const t = setup();
    const { as, userId } = await signIn(t, "Ada");

    await t.run(async (ctx) => {
      const contentId = await ctx.storage.store(new Blob(["x"]));

      for (let index = 0; index < 500; index += 1) {
        await ctx.db.insert("documents", {
          contentId,
          kind: "text",
          lastModified: index,
          name: `note ${index}.txt`,
          size: 1,
          source: "paste",
          updatedAt: index,
          userId,
          version: 1,
        });
      }
    });

    await expect(createText(as, t)).rejects.toThrow(/up to 500 documents/);
    // The refused upload is thrown away; the documents' own file is kept.
    expect(await as.query(api.documents.list, {})).toHaveLength(500);
  });
});

describe("removing a document", () => {
  it("deletes the record, its text and its original", async () => {
    const t = setup();
    const { as } = await signIn(t, "Ada");
    const contentId = await store(t, "extracted text");
    const originalId = await store(t, "%PDF-1.7");
    const created = await as.mutation(api.documents.create, {
      contentId,
      kind: "pdf",
      lastModified: 1,
      name: "report.pdf",
      originalId,
      pageCount: 1,
      size: 8,
      source: "file",
    });

    if (created.status !== "saved") {
      throw new Error(created.message);
    }

    const { id } = created;

    await as.mutation(api.documents.remove, { id });

    expect(await as.query(api.documents.get, { id })).toBeNull();
    expect(await as.query(api.documents.list, {})).toEqual([]);
    expect(await exists(t, contentId)).toBe(false);
    expect(await exists(t, originalId)).toBe(false);
  });
});
