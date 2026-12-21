import type { ReactNode } from "react";
import type { NativePageProps } from "./types";
import { Prose } from "./Copy";
import { SiteChrome } from "./SiteChrome";

export function PageShell({
  config,
  content,
  children,
  wide,
  pageClass,
  headExtra,
}: Omit<NativePageProps, "route"> & {
  children: ReactNode;
  wide?: boolean;
  /** Extra class on the main element, so a page can scope its own styles. */
  pageClass?: string;
  /** Optional control beside the title, used by the pricing billing toggle. */
  headExtra?: ReactNode;
}) {
  return (
    <SiteChrome config={config}>
      <main className={["page", wide ? "page-wide" : "", pageClass ?? ""].filter(Boolean).join(" ")}>
        <header className="page-head">
          <h1>{content.h1}</h1>
          {headExtra}
          {content.heroText ? <div className="lede"><Prose text={content.heroText} /></div> : null}
        </header>
        {children}
      </main>
    </SiteChrome>
  );
}
