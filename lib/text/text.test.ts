import { describe, expect, it } from "vitest";

import { decodeText } from "@/lib/text/decode";
import { parseDelimited, sniffDelimiter } from "@/lib/text/delimited";
import { getTextFormat } from "@/lib/text/format";
import { getProseBlocks, getProseParagraphs } from "@/lib/text/prose";

const encode = (text: string) => new TextEncoder().encode(text);

describe("decodeText", () => {
  it("reads UTF-8 and normalizes line endings", () => {
    expect(decodeText(encode("café\r\nline two\rthree"))).toBe(
      "café\nline two\nthree",
    );
    expect(decodeText(new Uint8Array())).toBe("");
  });

  it("keeps tabs, form feeds and terminal colour codes", () => {
    expect(decodeText(encode("a\tb\f\u001b[31mred\u001b[0m"))).toBe(
      "a\tb\f\u001b[31mred\u001b[0m",
    );
  });

  it("reads UTF-16 by its byte-order mark", () => {
    const bytes = new Uint8Array([0xff, 0xfe, 0x68, 0x00, 0x69, 0x00]);

    expect(decodeText(bytes)).toBe("hi");
  });

  it("falls back to Windows-1252 for older text", () => {
    expect(decodeText(new Uint8Array([0x63, 0x61, 0x66, 0xe9]))).toBe("café");
  });

  it("refuses binary", () => {
    // A PNG signature, with its zero bytes.
    expect(
      decodeText(
        new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]),
      ),
    ).toBeNull();
    // No zero bytes, but control characters throughout.
    expect(
      decodeText(
        new Uint8Array(
          Array.from({ length: 64 }, (_, i) => (i % 2 ? 0x41 : 0x01)),
        ),
      ),
    ).toBeNull();
  });
});

describe("getTextFormat", () => {
  it("reads plain text as prose", () => {
    expect(getTextFormat("notes.txt")).toEqual({
      kind: "prose",
      label: "Plain text",
    });
    expect(getTextFormat("README").kind).toBe("prose");
    expect(getTextFormat("LICENSE").kind).toBe("prose");
  });

  it("reads delimited data as a table", () => {
    expect(getTextFormat("trade.csv")).toMatchObject({
      delimiter: "sniff",
      kind: "table",
    });
    expect(getTextFormat("trade.TSV")).toMatchObject({
      delimiter: "\t",
      kind: "table",
    });
  });

  it("knows code by extension and by name", () => {
    expect(getTextFormat("main.py")).toMatchObject({
      label: "Python",
      language: "python",
      wrap: false,
    });
    expect(getTextFormat("Dockerfile")).toMatchObject({
      language: "dockerfile",
    });
    expect(getTextFormat(".env.local")).toMatchObject({ language: "dotenv" });
    expect(getTextFormat(".zshrc")).toMatchObject({ language: "shellscript" });
  });

  it("wraps logs and shows unknown text plainly", () => {
    expect(getTextFormat("server.log")).toMatchObject({
      language: "log",
      wrap: true,
    });
    expect(getTextFormat("movie.srt")).toEqual({
      kind: "code",
      label: "SRT text",
      language: null,
      wrap: true,
    });
    expect(getTextFormat("hosts")).toMatchObject({
      label: "Text",
      language: null,
    });
  });
});

describe("parseDelimited", () => {
  it("parses quoted fields, doubled quotes and line breaks in quotes", () => {
    const table = parseDelimited(
      'name,note\n"Lagos, NG","said ""hi""\nthen left"\nAbuja,\n',
      ",",
    );

    expect(table.rows).toEqual([
      ["name", "note"],
      ["Lagos, NG", 'said "hi"\nthen left'],
      ["Abuja", ""],
    ]);
    expect(table.columns).toBe(2);
  });

  it("finds a CSV's delimiter from its first line", () => {
    expect(sniffDelimiter("a;b;c\n1;2;3")).toBe(";");
    expect(sniffDelimiter('"x,y";b;c')).toBe(";");
    expect(sniffDelimiter("a,b")).toBe(",");
    expect(parseDelimited("a;b\n1;2", "sniff").rows).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });

  it("counts the widest row as the table's width", () => {
    expect(parseDelimited("a\tb\n1\t2\t3", "\t").columns).toBe(3);
  });
});

describe("prose", () => {
  it("splits paragraphs on blank lines and keeps their first line", () => {
    expect(getProseParagraphs("One\ntwo\n\n\nThree\n")).toEqual([
      { line: 1, text: "One\ntwo" },
      { line: 5, text: "Three" },
    ]);
  });

  it("reads hard-wrapped lines as one passage", () => {
    expect(getProseBlocks("A long\n  sentence.")).toEqual([
      { sourceLine: 1, text: "A long sentence.", type: "paragraph" },
    ]);
  });
});
