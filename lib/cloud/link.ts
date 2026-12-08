// What ties an open document to its copy in the cloud: the cloud document's
// id, the account that keeps it, the version this device last saw, and a
// fingerprint of the name and text at that version. Text or a name that no
// longer matches the fingerprint is an edit not yet saved to the cloud.

export type CloudLink = {
  hash: string;
  id: string;
  owner: string;
  version: number;
};

/** A short fingerprint of a document's name and text (FNV-1a, 32 bits). */
export function fingerprintDocument(name: string, content: string) {
  const text = `${name}\u0000${content}`;
  let hash = 0x811c9dc5;

  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }

  return `${text.length.toString(36)}-${(hash >>> 0).toString(36)}`;
}

/** Whether a document has changes the cloud has not yet received. */
export function hasUnsyncedChanges(file: {
  cloud?: CloudLink;
  content: string;
  name: string;
}) {
  return Boolean(
    file.cloud &&
      file.cloud.hash !== fingerprintDocument(file.name, file.content),
  );
}

/** Reads a stored link, or nothing when it is not one. */
export function normalizeCloudLink(value: unknown): CloudLink | undefined {
  if (
    typeof value !== "object" ||
    value === null ||
    !("id" in value) ||
    !("owner" in value) ||
    !("version" in value) ||
    !("hash" in value)
  ) {
    return undefined;
  }

  const { hash, id, owner, version } = value as Record<string, unknown>;

  return typeof id === "string" &&
    id.length > 0 &&
    typeof hash === "string" &&
    typeof owner === "string" &&
    owner.length > 0 &&
    typeof version === "number" &&
    Number.isInteger(version) &&
    version > 0
    ? { hash, id, owner, version }
    : undefined;
}
