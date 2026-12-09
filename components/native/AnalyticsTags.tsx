"use client";

import { useEffect } from "react";
import { siteConfig } from "../../lib/site-config";
import buildEnv from "../../lib/generated/build-env.json";

type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  clarity?: ((...args: unknown[]) => void) & { q?: IArguments[] };
};

function appendScript(attrs: Record<string, string>): void {
  const script = document.createElement("script");
  script.async = true;
  for (const [name, value] of Object.entries(attrs)) {
    if (name === "src") script.src = value;
    else script.setAttribute(name, value);
  }
  document.head.appendChild(script);
}

/**
 * Loads the owner's analytics tags from siteConfig.analyticsTags.
 * Renders nothing. Appends scripts only on the production build
 * (NEXT_PUBLIC_BUILD_ENV=production). The config is read before that
 * comparison so the measurement ids stay in every bundle the data-line
 * check reads, including a preview compile that folds the production branch.
 */
export function AnalyticsTags() {
  useEffect(() => {
    const tags = siteConfig.analyticsTags;
    // Read from the JSON the prebuild writes. A process.env comparison is
    // folded out of the bundle, which either drops the measurement ids or
    // the production-only guard.
    const production = buildEnv.NEXT_PUBLIC_BUILD_ENV === "production";
    if (!tags || !production || typeof document === "undefined") return;

    const win = window as AnalyticsWindow;

    if (tags.ga4) {
      win.dataLayer = win.dataLayer || [];
      win.gtag = function gtag() {
        win.dataLayer!.push(arguments);
      };
      win.gtag("js", new Date());
      win.gtag("config", tags.ga4);
      appendScript({ src: `https://www.googletagmanager.com/gtag/js?id=${tags.ga4}` });
    }

    if (tags.clarity) {
      win.clarity =
        win.clarity ||
        function clarity() {
          (win.clarity!.q = win.clarity!.q || []).push(arguments);
        };
      appendScript({ src: `https://www.clarity.ms/tag/${tags.clarity}` });
    }

    if (tags.gtm) {
      win.dataLayer = win.dataLayer || [];
      win.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      appendScript({ src: `https://www.googletagmanager.com/gtm.js?id=${tags.gtm}` });
    }

    if (tags.cloudflare) {
      appendScript({
        src: "https://static.cloudflareinsights.com/beacon.min.js",
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    if (tags.plausible?.src && tags.plausible.domain) {
      appendScript({
        defer: "true",
        src: tags.plausible.src,
        "data-domain": tags.plausible.domain,
      });
    }
  }, []);

  return null;
}
