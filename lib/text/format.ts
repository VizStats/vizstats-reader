// How the reader shows a text file that is not Markdown, a screenplay or a
// PDF: prose as paragraphs, delimited data as a table, and everything else as
// numbered lines, highlighted when the language is known. The file's name
// decides; its content was already checked to be text when it was opened.

export type TableDelimiter = "," | ";" | "\t" | "|";

export type TextFormat =
  | { kind: "prose"; label: string }
  | { delimiter: TableDelimiter | "sniff"; kind: "table"; label: string }
  | {
      kind: "code";
      label: string;
      // A shiki language id, or null to show the lines as they are.
      language: null | string;
      // Long lines wrap in logs and unknown text; code keeps its columns.
      wrap: boolean;
    };

type CodeEntry = [extensions: string[], label: string, language: string];

const CODE_FORMATS: CodeEntry[] = [
  [["js", "mjs", "cjs"], "JavaScript", "javascript"],
  [["jsx"], "JavaScript (JSX)", "jsx"],
  [["ts", "mts", "cts"], "TypeScript", "typescript"],
  [["tsx"], "TypeScript (TSX)", "tsx"],
  [["json", "geojson", "topojson", "webmanifest", "har"], "JSON", "json"],
  [["jsonc"], "JSON with comments", "jsonc"],
  [["json5"], "JSON5", "json5"],
  [["jsonl", "ndjson"], "JSON Lines", "json"],
  [["yaml", "yml"], "YAML", "yaml"],
  [["toml"], "TOML", "toml"],
  [
    ["ini", "cfg", "conf", "editorconfig", "npmrc", "gitconfig"],
    "Config",
    "ini",
  ],
  [["properties"], "Properties", "properties"],
  [["env"], "Environment", "dotenv"],
  [
    ["xml", "xsd", "xsl", "xslt", "plist", "rss", "atom", "kml", "gpx", "fdxt"],
    "XML",
    "xml",
  ],
  [["svg"], "SVG", "xml"],
  [["html", "htm", "xhtml"], "HTML", "html"],
  [["css"], "CSS", "css"],
  [["scss"], "SCSS", "scss"],
  [["sass"], "Sass", "sass"],
  [["less"], "Less", "less"],
  [["py", "pyw", "pyi"], "Python", "python"],
  [["ipynb"], "Jupyter notebook", "json"],
  [["rb", "rake", "gemspec"], "Ruby", "ruby"],
  [["go"], "Go", "go"],
  [["rs"], "Rust", "rust"],
  [["java"], "Java", "java"],
  [["kt", "kts"], "Kotlin", "kotlin"],
  [["swift"], "Swift", "swift"],
  [["c", "h"], "C", "c"],
  [["cc", "cpp", "cxx", "hh", "hpp", "hxx"], "C++", "cpp"],
  [["m", "mm"], "Objective-C", "objective-c"],
  [["cs"], "C#", "csharp"],
  [["fs", "fsx"], "F#", "fsharp"],
  [["vb"], "Visual Basic", "vb"],
  [["php"], "PHP", "php"],
  [["sql"], "SQL", "sql"],
  [["sh", "bash", "zsh", "ksh", "command"], "Shell script", "shellscript"],
  [["fish"], "Fish", "fish"],
  [["ps1", "psm1", "psd1"], "PowerShell", "powershell"],
  [["bat", "cmd"], "Batch", "bat"],
  [["dockerfile"], "Dockerfile", "dockerfile"],
  [["mk", "mak"], "Makefile", "makefile"],
  [["cmake"], "CMake", "cmake"],
  [["r"], "R", "r"],
  [["jl"], "Julia", "julia"],
  [["lua"], "Lua", "lua"],
  [["pl", "pm"], "Perl", "perl"],
  [["dart"], "Dart", "dart"],
  [["scala", "sc"], "Scala", "scala"],
  [["groovy", "gradle"], "Groovy", "groovy"],
  [["hs"], "Haskell", "haskell"],
  [["ex", "exs"], "Elixir", "elixir"],
  [["erl", "hrl"], "Erlang", "erlang"],
  [["clj", "cljs", "cljc", "edn"], "Clojure", "clojure"],
  [["elm"], "Elm", "elm"],
  [["ml", "mli"], "OCaml", "ocaml"],
  [["nim"], "Nim", "nim"],
  [["zig"], "Zig", "zig"],
  [["cr"], "Crystal", "crystal"],
  [["coffee"], "CoffeeScript", "coffee"],
  [["graphql", "gql"], "GraphQL", "graphql"],
  [["vue"], "Vue", "vue"],
  [["svelte"], "Svelte", "svelte"],
  [["astro"], "Astro", "astro"],
  [["mdx"], "MDX", "mdx"],
  [["rst"], "reStructuredText", "rst"],
  [["adoc", "asciidoc"], "AsciiDoc", "asciidoc"],
  [["org"], "Org", "org"],
  [["tex", "sty", "cls", "ltx"], "LaTeX", "latex"],
  [["bib"], "BibTeX", "bibtex"],
  [["diff", "patch"], "Diff", "diff"],
  [["tf", "tfvars"], "Terraform", "terraform"],
  [["hcl"], "HCL", "hcl"],
  [["nix"], "Nix", "nix"],
  [["prisma"], "Prisma", "prisma"],
  [["proto"], "Protocol Buffers", "proto"],
  [["sol"], "Solidity", "solidity"],
  [["glsl", "vert", "frag"], "GLSL", "glsl"],
  [["wgsl"], "WGSL", "wgsl"],
  [["hlsl"], "HLSL", "hlsl"],
  [["v", "sv"], "Verilog", "verilog"],
  [["vhd", "vhdl"], "VHDL", "vhdl"],
  [["asm", "s"], "Assembly", "asm"],
  [["tcl"], "Tcl", "tcl"],
  [["vim"], "Vim script", "viml"],
  [["pug"], "Pug", "pug"],
  [["hbs", "handlebars"], "Handlebars", "handlebars"],
  [["twig"], "Twig", "twig"],
  [["liquid"], "Liquid", "liquid"],
  [["j2", "jinja", "jinja2"], "Jinja", "jinja"],
  [["matlab"], "MATLAB", "matlab"],
  [["f90", "f95", "f03"], "Fortran", "fortran-free-form"],
  [["nginx"], "Nginx config", "nginx"],
  [["htaccess"], "Apache config", "apache"],
];

const CODE_BY_EXTENSION = new Map(
  CODE_FORMATS.flatMap(([extensions, label, language]) =>
    extensions.map((extension) => [extension, { label, language }] as const),
  ),
);

// Files known by their whole name rather than an extension.
const CODE_BY_NAME = new Map<string, { label: string; language: string }>([
  ["dockerfile", { label: "Dockerfile", language: "dockerfile" }],
  ["containerfile", { label: "Dockerfile", language: "dockerfile" }],
  ["makefile", { label: "Makefile", language: "makefile" }],
  ["gnumakefile", { label: "Makefile", language: "makefile" }],
  ["cmakelists.txt", { label: "CMake", language: "cmake" }],
  ["gemfile", { label: "Ruby", language: "ruby" }],
  ["rakefile", { label: "Ruby", language: "ruby" }],
  ["podfile", { label: "Ruby", language: "ruby" }],
  ["vagrantfile", { label: "Ruby", language: "ruby" }],
  ["justfile", { label: "Makefile", language: "makefile" }],
  [".bashrc", { label: "Shell script", language: "shellscript" }],
  [".bash_profile", { label: "Shell script", language: "shellscript" }],
  [".zshrc", { label: "Shell script", language: "shellscript" }],
  [".zprofile", { label: "Shell script", language: "shellscript" }],
  [".profile", { label: "Shell script", language: "shellscript" }],
  [".gitconfig", { label: "Config", language: "ini" }],
  [".editorconfig", { label: "Config", language: "ini" }],
  [".npmrc", { label: "Config", language: "ini" }],
  [".htaccess", { label: "Apache config", language: "apache" }],
  ["nginx.conf", { label: "Nginx config", language: "nginx" }],
]);

const PROSE_EXTENSIONS = new Set(["txt", "text"]);
// Extensionless files that are almost always written for people to read.
const PROSE_NAMES = new Set([
  "authors",
  "changelog",
  "contributing",
  "contributors",
  "copying",
  "license",
  "licence",
  "notice",
  "readme",
  "todo",
]);

const TABLES: Record<
  string,
  { delimiter: TableDelimiter | "sniff"; label: string }
> = {
  csv: { delimiter: "sniff", label: "CSV" },
  psv: { delimiter: "|", label: "Pipe-separated values" },
  tab: { delimiter: "\t", label: "TSV" },
  tsv: { delimiter: "\t", label: "TSV" },
};

const LOG_EXTENSIONS = new Set(["log", "out", "err"]);

export function getTextFormat(name: string): TextFormat {
  const lowerName = name.trim().toLowerCase();
  const byName = CODE_BY_NAME.get(lowerName);

  if (byName) {
    return { kind: "code", ...byName, wrap: false };
  }

  // A leading dot names a dotfile, not an extension: `.env` is all name.
  const dot = lowerName.lastIndexOf(".");
  const extension = dot > 0 ? lowerName.slice(dot + 1) : "";
  const stem = dot > 0 ? lowerName.slice(0, dot) : lowerName;

  if (lowerName === ".env" || lowerName.startsWith(".env.")) {
    return {
      kind: "code",
      label: "Environment",
      language: "dotenv",
      wrap: false,
    };
  }

  if (
    PROSE_EXTENSIONS.has(extension) ||
    (!extension && PROSE_NAMES.has(stem))
  ) {
    return { kind: "prose", label: "Plain text" };
  }

  const table = TABLES[extension];

  if (table) {
    return { kind: "table", ...table };
  }

  if (LOG_EXTENSIONS.has(extension)) {
    return { kind: "code", label: "Log", language: "log", wrap: true };
  }

  const code = CODE_BY_EXTENSION.get(extension);

  if (code) {
    return { kind: "code", ...code, wrap: false };
  }

  return {
    kind: "code",
    label: extension ? `${extension.toUpperCase()} text` : "Text",
    language: null,
    wrap: true,
  };
}
