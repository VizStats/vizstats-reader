<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/assets/logo-mark.svg" />
  <img alt="VizStats Reader logo" src="public/assets/logo-mark-dark.svg" width="88" />
</picture>

<h1>VizStats Reader</h1>

<p>
  A fast, <strong>local-first</strong> reader for Markdown, PDFs, screenplays, and diagrams, with a browser-style, full-width interface.<br />
  Open, drop, or paste documents and read them in a clean, distraction-free preview — files stay in your browser unless you save them to the cloud.
</p>

<p>
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=next.js&logoColor=white" />
  <img alt="React" src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" />
  <img alt="shadcn/ui" src="https://img.shields.io/badge/shadcn/ui-000000?style=for-the-badge&logo=shadcnui&logoColor=white" />
  <img alt="Base UI" src="https://img.shields.io/badge/Base_UI-1A1A1A?style=for-the-badge" />
  <img alt="Turbopack" src="https://img.shields.io/badge/Turbopack-EF4444?style=for-the-badge&logo=turbopack&logoColor=white" />
  <img alt="pnpm" src="https://img.shields.io/badge/pnpm-F69220?style=for-the-badge&logo=pnpm&logoColor=white" />
</p>

</div>

## Features

- 🗂️ **Tabbed documents** — open multiple Markdown, Fountain, Final Draft, and PDF files at once, browser-style.
- 📥 **Multiple inputs** — choose or drop Markdown, Fountain, Final Draft, and PDF files, or paste Markdown (dialog or ⌘/Ctrl + V).
- 🧜 **Mermaid diagrams** — ` ```mermaid ` code blocks render as themed diagrams with a code toggle; `.mmd` / `.mermaid` files open as diagram documents.
- 🎬 **Screenplays** — `.fountain` / `.spmd` and Final Draft `.fdx` files render as printed script pages with a title page, page numbers, and an estimated runtime; print or save them as a standard script PDF; and see each scene's length in eighths of a page in the outline, alongside a table read with a voice for each character, line flags set while listening, and side-by-side editing.
- 📄 **PDF reading** — extract text into a reflowable reader and switch to the locally rendered original pages when layout matters.
- 👀 **Document views** — toggle between rendered Markdown and source, or between a reflowed PDF reader and original PDF pages.
- ✍️ **Editable preview** — switch the rendered preview into a Markdown-native rich editor with formatting controls.
- 🧭 **Outline navigation** — auto-generated heading outline with active-heading tracking as you scroll.
- 🔊 **Read aloud** — text-to-speech playback with play/pause, stop, and adjustable speed.
- 📊 **Document stats** — live word count, line count, and estimated reading time.
- 🌗 **Light & dark themes** — system-aware with a manual toggle.
- 🔒 **Local first** — parsing, rendering, persistence, and read-aloud generation happen in the browser; a document is uploaded only when you save it to the cloud.
- ☁️ **Cloud documents** — sign in with Google, save a document to the cloud from the ⋮ menu, and open it on any device; edits sync both ways.

Markdown is rendered with [react-markdown](https://github.com/remarkjs/react-markdown) using [remark-gfm](https://github.com/remarkjs/remark-gfm) for GitHub-flavored markdown (tables, task lists, strikethrough) and [rehype-sanitize](https://github.com/rehypejs/rehype-sanitize) plus custom URL/image sanitization. HTTP(S) images referenced by a document are fetched directly by the browser, while unsafe URL schemes remain blocked.

Mermaid diagrams render in the browser with [Mermaid](https://mermaid.js.org), loaded only when a document contains one. Diagrams render at Mermaid's `strict` security level (label HTML sanitized, click callbacks disabled) and follow the light/dark theme. A `.mmd` or `.mermaid` file opens as a Markdown document holding one `mermaid` block and downloads as `.md`.

Fountain screenplays are parsed in the browser by the reader's own parser (`lib/fountain/`), covering the [Fountain syntax](https://fountain.io/syntax): title page, scene headings and numbers, character cues and extensions, parentheticals, dual dialogue, transitions, centered text, lyrics, emphasis, sections, synopses, notes, boneyard, and page breaks. Sections and scene headings form the outline, each with its page number, and each scene with its length in eighths of a page, the unit production schedules use; sections, synopses, and notes show as annotations rather than script.

Final Draft scripts (`.fdx`) are converted to Fountain as they open (`lib/fountain/fdx.ts`), so every screenplay feature works on them: scene headings with their scene numbers, action, character cues, parentheticals, dialogue, dual dialogue, transitions, centered text, bold, italic and underline, page breaks, and scene summaries as synopses, following the script's own element settings for capitals, centering and new pages. The title page is keyed by its layout: centered text gives the title, credit, authors and source, draft lines and right-aligned text the draft date, and left-aligned text the contact block. Final Draft's script notes, revision marks and tagging are not carried over. Edits and flags save to the Fountain copy, which downloads as `.fountain`; the original `.fdx` is never changed.

Screenplays are laid out as printed pages (`lib/fountain/paginate.ts`): US Letter in 12pt Courier, 55 lines to the page, the page behind the one-page-per-minute rule, so the page count doubles as a runtime estimate. The title page prints on its own unnumbered cover, and body pages are numbered from page 2. Page breaks follow the industry conventions: a scene heading never ends a page, action splits only after a sentence with at least two lines on each side, and a speech that splits ends with (MORE) and resumes under its cue with (CONT'D). Wide columns show the page at true proportions; narrow ones keep the page breaks and reflow the text.

The print button (or the browser's own print command) sets the screenplay on US Letter sheets at true size, one sheet per page, with sections, synopses, and notes left off. Choose Save as PDF in the print dialog for a script PDF named after the document. Other documents print as before.

Read-aloud speaks a screenplay with scene headings in words ("Interior. House, day.") and parentheticals skipped. Turn on **Table read** in the voice settings and each speaking character reads in a voice of their own while the narrator voice reads scene headings, action, and transitions. Characters are cast automatically, leads first, never in the narrator's voice, each with a voice of their gender where the script gives it: words in the cue ("OLD WOMAN", "MRS. HALE"), the description that introduces them, and the pronouns the action uses after their name (`lib/fountain/genders.ts`). Characters the script never genders are cast from every voice, alternating so neighbouring leads sound unlike each other. Recast any of them from the cast list, grouped into female and male voices; the choice is kept for that script (by document name) in this browser. The natural engine casts from all 28 of its English voices. Device voices cast from the narrator's language and skip the novelty voices; a device seldom has a voice per character, so characters who share one are pitched apart.

While a screenplay is read aloud, the flag button (or F) flags the line being read without stopping the read, and pressing it again takes the flag off. A flag is a Fountain note, `[[Flag]]`, added to the end of that passage in the file (before a scene number or centering mark), so it shows in the preview, stays off the printed script, and travels with the file to other screenwriting apps; the outline counts the flagged lines in each scene. Title pages, sections, and transitions such as `CUT TO:` take no flag. Edit a screenplay in Source view or with the Edit button, which shows the Fountain text beside a live preview. Screenplays download as `.fountain`.

PDFs are parsed and rendered in the browser with [PDF.js](https://mozilla.github.io/pdf.js/). Text-based PDFs are converted into a reflowable, read-aloud-friendly view while the original pages remain available in a separate view. Scanned PDFs without an embedded text layer require OCR and are reported as unsupported. Password-protected PDFs are not currently supported.

Document files and extracted content stay in the browser. The current session, including original PDF data, is persisted locally in IndexedDB.

Signing in is optional. Signed in with Google, **Save to cloud** in a document's ⋮ menu stores that one document in the Reader's [Convex](https://convex.dev) backend (a PDF keeps its original pages too), and **Cloud documents…** in the account menu opens it on any other device. Nothing else is uploaded: documents you never save stay in the browser. A saved document syncs as you edit, a moment after typing stops, and pulls in edits made on another device when its tab holds none of its own; if both devices edited it, the local edit is kept as a copy named "(edited on another device)" rather than overwriting either. **Remove from cloud…** deletes the cloud copy and leaves the open tab as a local document. Limits: 500 documents per account, 5 MB of text and 25 MB per PDF original.

The optional natural read-aloud voice runs on-device after downloading its model on first use. That download does not include document content.

## Tech Stack

| Area       | Technology                                                                     |
| ---------- | ------------------------------------------------------------------------------ |
| Framework  | [Next.js 16](https://nextjs.org) (App Router, Turbopack)                       |
| UI runtime | [React 19](https://react.dev)                                                  |
| Language   | [TypeScript 5](https://www.typescriptlang.org)                                 |
| Styling    | [Tailwind CSS 4](https://tailwindcss.com)                                      |
| Components | [shadcn/ui](https://ui.shadcn.com) on [Base UI](https://base-ui.com)           |
| Markdown   | [react-markdown](https://github.com/remarkjs/react-markdown) · remark · rehype |
| Diagrams   | [Mermaid](https://mermaid.js.org)                                              |
| PDF        | [PDF.js](https://mozilla.github.io/pdf.js/)                                    |
| Icons      | [lucide-react](https://lucide.dev)                                             |
| Theming    | [next-themes](https://github.com/pacocoursey/next-themes)                      |
| Cloud      | [Convex](https://convex.dev) with [Convex Auth](https://labs.convex.dev/auth)  |
| Package    | [pnpm](https://pnpm.io)                                                        |

## Getting Started

Install dependencies and start the dev server:

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

Without `NEXT_PUBLIC_CONVEX_URL` the Reader runs fully local and shows no sign-in. To work on the cloud, run `npx convex dev` once to link the `vizstats-reader` Convex project (it writes `.env.local`), and keep it running beside `pnpm dev` while editing `convex/`. The deployment needs `JWT_PRIVATE_KEY`, `JWKS` and `SITE_URL` (Convex Auth) and `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` from a Google OAuth web client whose redirect URI is `https://<deployment>.convex.site/api/auth/callback/google`.

### Scripts

| Command      | Description                  |
| ------------ | ---------------------------- |
| `pnpm dev`   | Start the development server |
| `pnpm build` | Create a production build    |
| `pnpm start` | Run the production build     |
| `pnpm lint`  | Lint the project with ESLint |

## Project Structure

```
app/                          # Next.js App Router entry (layout, page, metadata)
convex/                       # Cloud backend: auth, schema, document functions
components/
  cloud/                      # Sign-in, cloud documents, sync
  markdown-reader/            # Feature UI, split by concern
    markdown-reader.tsx       # Container: state, tabs, layout
    reader-tabs.tsx           # Browser-style tab strip
    read-aloud-toolbar.tsx    # Text-to-speech controls
    paste-dialog.tsx          # Paste-markdown dialog
    markdown-preview.tsx      # Rendered markdown output
    mermaid-diagram.tsx       # Lazy Mermaid rendering for mermaid code blocks
    pdf-original-view.tsx     # Original PDF page rendering
    outline.tsx               # Heading outline
    file-summary.tsx          # File info + stats
    upload-drop-zone.tsx      # Empty-state / drop target
  ui/                         # shadcn/ui primitives
hooks/
  use-read-aloud.ts           # Speech-synthesis hook
lib/
  markdown/                   # Framework-free logic
    parse.ts                  # Markdown → block model (remark)
    ast.ts                    # AST helpers + heading slugger
    mermaid.ts                # Mermaid file detection, wrapping, theme config
    speech, stats, sanitize, document, types
  pdf/                        # PDF.js loading, text extraction, and conversion
  cloud/                      # Cloud link and change fingerprint
public/assets/                # Brand logo variants (light/dark)
```

## License

Private / internal project.
