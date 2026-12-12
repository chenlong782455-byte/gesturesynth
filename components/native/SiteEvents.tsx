"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    clarity?: (method: string, ...args: unknown[]) => void;
  }
}

const FUNNEL = ["page_view", "tool_open", "tool_start", "task_start", "task_complete", "paywall_shown", "cta_click", "checkout_click", "checkout_start", "first_paid_use", "price_view", "tool_job", "task_error", "export"] as const;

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
    // analytics is "aggregate": counts only. Send no sid, and keep no visit id
    // in sessionStorage, localStorage or a cookie.
    const record = (name: string, props: Record<string, unknown> = {}) => {
      events.push({ name, path: location.pathname, at: new Date().toISOString(), props });
      const body = JSON.stringify({ name, props, path: location.pathname });
      // fetch with keepalive, not sendBeacon: a beacon is sent as a CORS
      // request, and the Worker's answer has no ACAO header, so the browser
      // drops it. keepalive still survives the checkout navigation. The body
      // is cancelled so the request does not stay open and block network-idle.
      void fetch("/api/_site/events", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true })
        .then((response) => { response.body?.cancel(); })
        .catch(() => undefined);
      // Tag the recording so Studio can open Clarity filtered on this step.
      window.clarity?.("event", name);
      window.clarity?.("set", "funnel_step", name);
    };
    record("page_view", { entrance: entrance || otherHost, path: location.pathname });
    if (location.pathname === "/" || location.pathname === "") record("tool_open", { tool_id: "gesturesynth-instrument" });
    if (document.querySelector("[data-entry-offer], .plan-grid .price, [data-shipsite-paywall]")) {
      record("price_view", { where: location.pathname === "/pricing/" || location.pathname === "/pricing" ? "pricing" : "offer" });
    }
    document.querySelectorAll("[data-shipsite-paywall]").forEach((card) => {
      record("paywall_shown", {
        moment: card.getAttribute("data-shipsite-moment") || "page",
        offer_id: card.getAttribute("data-shipsite-offer") || "",
        where: location.pathname,
      });
    });
    (window as Window & { shipsiteRecord?: typeof record }).shipsiteRecord = record;
    // The buy link is a server-rendered checkout link, so the checkout event
    // is captured here, in the same turn as the click, before the page unloads.
    const onCheckout = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[data-shipsite-checkout]");
      if (!link) return;
      const plan = link.getAttribute("data-product") || link.getAttribute("data-shipsite-offer") || "";
      const moment = link.getAttribute("data-shipsite-moment") || "page";
      record("cta_click", { plan, offer_id: plan, moment, where: "pricing" });
      record("checkout_click", { plan, where: "pricing" });
      record("checkout", { plan, where: "pricing" });
      record("checkout_start", { plan, where: "pricing" });
    };
    // Capture phase, same as checkout: a download unloads or navigates before a
    // button handler can post, so the export event has to leave with the click.
    const onExport = (event: MouseEvent) => {
      const node = event.target as Element | null;
      const control = node?.closest?.(
        "button[data-action='export-take'], a[download], button[data-action='download-wav'], button[data-action='download-midi']",
      );
      if (!control) return;
      const format = control.getAttribute("data-export-format") || (control.hasAttribute("download") ? "audio" : "take");
      record("export", { tool_id: "take-export", format, where: "instrument" });
    };
    document.addEventListener("click", onCheckout, true);
    document.addEventListener("click", onExport, true);
    return () => {
      document.removeEventListener("click", onCheckout, true);
      document.removeEventListener("click", onExport, true);
    };
  }, []);
  return <span hidden data-shipsite-events={FUNNEL.join(" ")} />;
}
