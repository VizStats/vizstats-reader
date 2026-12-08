import type { TableDelimiter } from "@/lib/text/format";

export type DelimitedTable = {
  columns: number;
  delimiter: TableDelimiter;
  rows: string[][];
};

const SNIFFED: TableDelimiter[] = [",", ";", "\t", "|"];

// A CSV's delimiter is usually a comma, but spreadsheets in many locales
// write semicolons. The one that splits the first line most often wins.
export function sniffDelimiter(text: string): TableDelimiter {
  const end = text.indexOf("\n");
  const firstLine = (end === -1 ? text : text.slice(0, end)).slice(0, 4096);
  let best: TableDelimiter = ",";
  let bestCount = 0;

  for (const delimiter of SNIFFED) {
    const count = countOutsideQuotes(firstLine, delimiter);

    if (count > bestCount) {
      best = delimiter;
      bestCount = count;
    }
  }

  return best;
}

function countOutsideQuotes(line: string, delimiter: string) {
  let count = 0;
  let quoted = false;

  for (const character of line) {
    if (character === '"') {
      quoted = !quoted;
    } else if (!quoted && character === delimiter) {
      count += 1;
    }
  }

  return count;
}

// RFC 4180: fields may be quoted, quotes inside are doubled, and a quoted
// field may hold delimiters and line breaks. A trailing empty line is not a
// row.
export function parseDelimited(
  text: string,
  delimiter: TableDelimiter | "sniff",
): DelimitedTable {
  const separator = delimiter === "sniff" ? sniffDelimiter(text) : delimiter;
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  let index = 0;

  while (index < text.length) {
    const character = text[index]!;

    if (quoted) {
      if (character === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 2;
          continue;
        }

        quoted = false;
      } else {
        field += character;
      }

      index += 1;
      continue;
    }

    if (character === '"' && field === "") {
      quoted = true;
    } else if (character === separator) {
      row.push(field);
      field = "";
    } else if (character === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (character !== "\r") {
      field += character;
    }

    index += 1;
  }

  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return {
    columns: rows.reduce((widest, cells) => Math.max(widest, cells.length), 0),
    delimiter: separator,
    rows,
  };
}
