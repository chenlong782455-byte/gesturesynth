"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { SiteConfig } from "../../lib/site-config";

const NAV = [
  { href: "/", label: "Play" },
  { href: "/pricing/", label: "Pricing" },
  { href: "/about/", label: "About" },
  { href: "/hand-synthesizer/", label: "Hand synthesizer" },
  { href: "/gesture-synth-tutorial/", label: "Tutorial" },
  { href: "/gesture-chart/", label: "Gesture chart" },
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
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <Link className="brand" href="/" aria-label="Gesturesynth home">
          <img className="brand-logo" src="/favicon.svg" alt="" width={28} height={28} />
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
        <a className="header-sign-in" href="/api/auth/google/start?next=/account/" data-shipsite-google-login>
          Sign in with Google
        </a>
      </header>
      <div id="main">{children}</div>
      <footer className="site-footer">
        <p>Gesturesynth plays in the browser. Audio stays on this device unless you download it.</p>
        <p className="license-credit">Chord names use Tonal (MIT). Hand landmarks use MediaPipe Tasks Vision (Apache-2.0).</p>
        <p className="license-credit">
          Chord voicings follow the public-domain major and minor triads catalogued by{" "}
          <a href="https://github.com/tonaljs/tonal" rel="noopener noreferrer">Tonal</a>
          {" "}(MIT). Hand tracking uses MediaPipe Hand Landmarker, © Google LLC, Apache-2.0.
        </p>
        <p className="license-credit">
          Made with{" "}
          <a href="https://shipsite.ai" rel="noopener noreferrer">ShipSite.ai</a>
        </p>
        <nav aria-label="Footer">
          <ul>
            <li><Link href="/pricing/">Pricing</Link></li>
            <li><a href="/api/pay/portal" data-shipsite-billing-portal>Manage subscription</a></li>
            <li><Link href="/contact/">Contact</Link></li>
            <li><Link href="/about/">About</Link></li>
            <li><Link href="/hand-synthesizer/">Hand synthesizer</Link></li>
            <li><Link href="/gesture-synth-tutorial/">Gesture synth tutorial</Link></li>
            <li><Link href="/gesture-chart/">Gesture chart</Link></li>
            <li><Link href="/privacy/">Privacy</Link></li>
            <li><Link href="/terms/">Terms</Link></li>
            <li><Link href="/refund/">Refunds</Link></li>
            <li><Link href="/feedback/">Feedback</Link></li>
          </ul>
        </nav>
      </footer>
    </>
  );
}
