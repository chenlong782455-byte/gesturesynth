"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { SiteConfig } from "../../lib/site-config";

const NAV = [
  { href: "/", label: "Play" },
  { href: "/pricing/", label: "Pricing" },
  { href: "/about/", label: "About" },
  { href: "/contact/", label: "Contact" },
] as const;

export function SiteChrome({
  config,
  children,
}: {
  config: SiteConfig;
  children: ReactNode;
}) {
  const pathname = usePathname() || "/";
  const current = pathname.endsWith("/") ? pathname : `${pathname}/`;
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <Link className="brand" href="/" aria-label="Gesturesynth home">
          <span className="brand-mark" aria-hidden="true">
            <i />
            <i className="narrow" />
            <b />
          </span>
          {config.brandName}
        </Link>
        <nav aria-label="Primary">
          <ul>
            {NAV.map((item) => {
              const active = item.href === "/" ? current === "/" : current.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link href={item.href} aria-current={active ? "page" : undefined}>
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </header>
      <div id="main">{children}</div>
      <footer className="site-footer">
        <p>Gesturesynth plays in the browser. Audio stays on this device unless you download it.</p>
        <nav aria-label="Footer">
          <ul>
            <li><Link href="/pricing/">Pricing</Link></li>
            <li><Link href="/account/">Account</Link></li>
            <li><Link href="/contact/">Contact</Link></li>
            <li><Link href="/about/">About</Link></li>
            <li><Link href="/privacy/">Privacy</Link></li>
            <li><Link href="/terms/">Terms</Link></li>
            <li><Link href="/refund/">Refunds</Link></li>
          </ul>
        </nav>
      </footer>
    </>
  );
}
