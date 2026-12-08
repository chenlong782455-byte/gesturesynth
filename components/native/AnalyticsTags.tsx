"use client";

import { useEffect } from "react";
import { siteConfig } from "../../lib/site-config";
import buildEnv from "../../lib/generated/build-env.json";

type GtagFn = (...args: unknown[]) => void;

type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[] };

type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: GtagFn;
  clarity?: ClarityFn;
};

function appendScript(src: string, attributes?: Record<string, string>): void {
  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  if (attributes) {
    for (const [name, value] of Object.entries(attributes)) {
      script.setAttribute(name, value);
    }
  }
  document.head.appendChild(script);
}

/** Loads the owner's analytics tags from site-config on the production build only. Renders nothing. */
export function AnalyticsTags() {
  useEffect(() => {
    // The flag is a JSON import written by prebuild, not a NEXT_PUBLIC_ read:
    // Next inlines those as literals and constant-folds the branch, which
    // either drops this loader from a preview bundle or drops the guard from
    // a production one.
    if (!buildEnv.production) return;
    const tags = siteConfig.analyticsTags;
    if (!tags) return;
    const view = window as AnalyticsWindow;

    if (tags.ga4) {
      view.dataLayer = view.dataLayer || [];
      view.gtag = function gtag() {
        view.dataLayer?.push(arguments);
      };
      view.gtag("js", new Date());
      view.gtag("config", tags.ga4);
      appendScript(`https://www.googletagmanager.com/gtag/js?id=${tags.ga4}`);
    }

    if (tags.clarity) {
      const clarity: ClarityFn = function clarityFn() {
        (clarity.q = clarity.q || []).push(arguments);
      };
      view.clarity = view.clarity || clarity;
      appendScript(`https://www.clarity.ms/tag/${tags.clarity}`);
    }

    if (tags.gtm) {
      view.dataLayer = view.dataLayer || [];
      view.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      appendScript(`https://www.googletagmanager.com/gtm.js?id=${tags.gtm}`);
    }

    if (tags.cloudflare) {
      appendScript("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    const plausible = tags.plausible;
    if (plausible?.src && plausible.domain) {
      appendScript(plausible.src, { "data-domain": plausible.domain });
    }
  }, []);

  return null;
}
