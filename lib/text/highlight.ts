import type { HighlighterCore } from "shiki/core";

// A token's colour in each theme; the stylesheet picks by the page's theme.
export type HighlightedToken = {
  content: string;
  dark?: string;
  light?: string;
};

// Past this, highlighting costs more than it gives: the lines show plain.
export const MAX_HIGHLIGHT_CHARACTERS = 400_000;

let highlighterPromise: null | Promise<HighlighterCore> = null;

// Loaded on first use, so the reader pays for highlighting only when a code
// file is open, and then only for that file's language. The JavaScript regex
// engine needs no WebAssembly.
function getHighlighter() {
  highlighterPromise ??= Promise.all([
    import("shiki/core"),
    import("shiki/engine/javascript"),
    import("shiki/themes"),
  ]).then(
    ([
      { createHighlighterCore },
      { createJavaScriptRegexEngine },
      { bundledThemes },
    ]) =>
      createHighlighterCore({
        engine: createJavaScriptRegexEngine({ forgiving: true }),
        langs: [],
        themes: [
          bundledThemes["github-light"](),
          bundledThemes["github-dark"](),
        ],
      }),
  );

  return highlighterPromise;
}

export async function highlightCode(
  code: string,
  language: string,
): Promise<HighlightedToken[][] | null> {
  if (code.length > MAX_HIGHLIGHT_CHARACTERS) {
    return null;
  }

  const [{ bundledLanguages }, highlighter] = await Promise.all([
    import("shiki/langs"),
    getHighlighter(),
  ]);
  const loader = bundledLanguages[language as keyof typeof bundledLanguages];

  if (!loader) {
    return null;
  }

  if (!highlighter.getLoadedLanguages().includes(language)) {
    await highlighter.loadLanguage(loader);
  }

  const { tokens } = highlighter.codeToTokens(code, {
    defaultColor: false,
    lang: language,
    themes: { dark: "github-dark", light: "github-light" },
  });

  return tokens.map((line) =>
    line.map((token) => {
      const style = token.htmlStyle as Record<string, string> | undefined;

      return {
        content: token.content,
        dark: style?.["--shiki-dark"],
        light: style?.["--shiki-light"],
      };
    }),
  );
}
