import type { Metadata } from "next";
import { Courier_Prime, Geist, Geist_Mono, Outfit } from "next/font/google";
import "@mdxeditor/editor/style.css";
import "@/styles/globals.css";
import "@/styles/markdown-editor.css";
import { cn } from "@/lib/utils";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { CloudProvider } from "@/components/cloud/cloud-provider";

// VizStats Studio's typeface, so the two tools read as one family.
const outfit = Outfit({ subsets: ["latin"], variable: "--font-sans" });

// Screenplays only, so it is not preloaded on every page.
const courierPrime = Courier_Prime({
  preload: false,
  style: ["normal", "italic"],
  variable: "--font-screenplay",
  weight: ["400", "700"],
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "VizStats Reader",
  description:
    "Read Markdown, PDFs, screenplays and diagrams in your browser. Only what you save to the cloud leaves it.",
  icons: {
    icon: [
      // Theme-aware SVG favicon (preferred by modern browsers).
      {
        url: "/assets/icon-dark.svg",
        type: "image/svg+xml",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/assets/icon.svg",
        type: "image/svg+xml",
        media: "(prefers-color-scheme: dark)",
      },
      // PNG fallback for browsers without SVG favicon support.
      {
        url: "/assets/icon-dark.png",
        type: "image/png",
        sizes: "512x400",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/assets/icon.png",
        type: "image/png",
        sizes: "512x399",
        media: "(prefers-color-scheme: dark)",
      },
    ],
    shortcut: [{ url: "/assets/icon.png", type: "image/png" }],
    apple: [{ url: "/assets/icon.png", sizes: "512x399", type: "image/png" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "h-full",
        "antialiased",
        geistSans.variable,
        geistMono.variable,
        courierPrime.variable,
        "font-sans",
        outfit.variable,
      )}
    >
      <body className="min-h-dvh">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <CloudProvider>
            <TooltipProvider>
              {children}
              <Toaster />
            </TooltipProvider>
          </CloudProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
