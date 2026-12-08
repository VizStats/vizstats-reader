// Reads a file's bytes as text, or returns null when they are not text. The
// reader opens any text file whatever its name, so this, not the extension,
// is what keeps images, archives and executables out.

const SAMPLE_BYTES = 8192;
// Share of control characters, in the sample, above which the bytes are
// taken for binary. Text uses tab, newline, carriage return, form feed and,
// in terminal logs, escape and backspace; binary scatters the rest.
const MAX_CONTROL_SHARE = 0.05;

export function decodeText(bytes: Uint8Array): null | string {
  if (bytes.length === 0) {
    return "";
  }

  // UTF-16 is text full of zero bytes, so its byte-order mark must be read
  // before zero bytes are taken as a sign of binary.
  if (bytes[0] === 0xff && bytes[1] === 0xfe) {
    return checked(new TextDecoder("utf-16le").decode(bytes));
  }

  if (bytes[0] === 0xfe && bytes[1] === 0xff) {
    return checked(new TextDecoder("utf-16be").decode(bytes));
  }

  if (bytes.subarray(0, SAMPLE_BYTES).includes(0)) {
    return null;
  }

  let text: string;

  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    // Older text files are often Windows-1252, which every byte decodes as.
    text = new TextDecoder("windows-1252").decode(bytes);
  }

  return checked(text);
}

function checked(text: string) {
  const sample = text.slice(0, SAMPLE_BYTES);
  let controls = 0;

  for (let index = 0; index < sample.length; index += 1) {
    const code = sample.charCodeAt(index);

    if (
      (code < 32 &&
        code !== 8 &&
        code !== 9 &&
        code !== 10 &&
        code !== 12 &&
        code !== 13 &&
        code !== 27) ||
      code === 127 ||
      code === 0xfffd
    ) {
      controls += 1;
    }
  }

  return sample.length > 0 && controls / sample.length > MAX_CONTROL_SHARE
    ? null
    : text.replace(/\r\n?/g, "\n");
}
