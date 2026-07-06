import { HeadContent, Link, Scripts, createRootRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import appCss from "../styles.css?url";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "IZONE ASR Review Lab" },
      {
        name: "description",
        content: "Human review workspace for IELTS speech-to-text experiments.",
      },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <header className="site-header">
          <Link className="brand" to="/">
            <span className="brand-mark">IZ</span>
            <span>
              <strong>ASR Review Lab</strong>
              <small>IELTS transcription fidelity</small>
            </span>
          </Link>
          <nav>
            <Link to="/" activeOptions={{ exact: true }}>
              Overview
            </Link>
          </nav>
        </header>
        {children}
        <footer>IZONE · Verbatim transcripts remain authoritative</footer>
        <Scripts />
      </body>
    </html>
  );
}
