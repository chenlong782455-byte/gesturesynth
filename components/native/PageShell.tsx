import type { ReactNode } from "react";
import type { NativePageProps } from "./types";
import { Prose } from "./Copy";
import { SiteChrome } from "./SiteChrome";

export function PageShell({
  config,
  content,
  children,
  wide,
}: Omit<NativePageProps, "route"> & {
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <SiteChrome config={config}>
      <main className={wide ? "page page-wide" : "page"}>
        <header className="page-head">
          <h1>{content.h1}</h1>
          {content.heroText ? <div className="lede"><Prose text={content.heroText} /></div> : null}
        </header>
        {children}
      </main>
    </SiteChrome>
  );
}
