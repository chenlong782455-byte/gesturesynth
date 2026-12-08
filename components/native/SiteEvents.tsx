"use client";

import { useEffect } from "react";

const FUNNEL = ["page_view", "tool_open", "task_start", "tool_job", "task_error"] as const;

/** First-party analytics helper. Ids stay in lib/site-config.json; this only posts events. */
export function SiteEvents() {
  useEffect(() => {
    const key = "shipsite.entrance";
    let entrance = false;
    try {
      entrance = sessionStorage.getItem(key) !== "1";
      if (entrance) sessionStorage.setItem(key, "1");
    } catch {
      entrance = true;
    }
    const referrer = document.referrer;
    let otherHost = false;
    try {
      otherHost = Boolean(referrer) && new URL(referrer).host !== location.host;
    } catch {
      otherHost = false;
    }
    const events = (window as Window & { __shipsiteEvents?: unknown[] }).__shipsiteEvents ?? [];
    (window as Window & { __shipsiteEvents?: unknown[] }).__shipsiteEvents = events;
    const record = (name: string, props: Record<string, unknown> = {}) => {
      const event = { name, props, at: Date.now() };
      events.push(event);
      const body = JSON.stringify({ name, props, environment: "production", path: location.pathname, site: location.origin });
      if (navigator.sendBeacon) {
        navigator.sendBeacon("/api/_site/events", new Blob([body], { type: "application/json" }));
      } else {
        void fetch("/api/_site/events", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true }).catch(() => undefined);
      }
    };
    record("page_view", { entrance: entrance || otherHost, path: location.pathname });
    (window as Window & { shipsiteRecord?: typeof record }).shipsiteRecord = record;
  }, []);
  return <span hidden data-shipsite-events={FUNNEL.join(" ")} />;
}
