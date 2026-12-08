import { describe, expect, it } from "vitest";

import {
  fingerprintDocument,
  hasUnsyncedChanges,
  normalizeCloudLink,
} from "./link";

describe("cloud link", () => {
  it("fingerprints the name and text together", () => {
    const base = fingerprintDocument("notes.md", "Hello");

    expect(fingerprintDocument("notes.md", "Hello")).toBe(base);
    expect(fingerprintDocument("notes.md", "Hello!")).not.toBe(base);
    expect(fingerprintDocument("other.md", "Hello")).not.toBe(base);
  });

  it("finds edits the cloud has not received", () => {
    const cloud = {
      hash: fingerprintDocument("notes.md", "Hello"),
      id: "doc1",
      owner: "user1",
      version: 3,
    };

    expect(
      hasUnsyncedChanges({ cloud, content: "Hello", name: "notes.md" }),
    ).toBe(false);
    expect(hasUnsyncedChanges({ cloud, content: "Hi", name: "notes.md" })).toBe(
      true,
    );
    expect(hasUnsyncedChanges({ content: "Hi", name: "notes.md" })).toBe(false);
  });

  it("reads only well-formed stored links", () => {
    expect(
      normalizeCloudLink({
        hash: "a-b",
        id: "doc1",
        owner: "user1",
        version: 2,
      }),
    ).toEqual({ hash: "a-b", id: "doc1", owner: "user1", version: 2 });
    expect(
      normalizeCloudLink({ hash: "a-b", id: "", owner: "user1", version: 2 }),
    ).toBeUndefined();
    expect(
      normalizeCloudLink({
        hash: "a-b",
        id: "doc1",
        owner: "user1",
        version: 0,
      }),
    ).toBeUndefined();
    expect(normalizeCloudLink(null)).toBeUndefined();
  });
});
