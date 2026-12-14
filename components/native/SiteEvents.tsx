"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    clarity?: (method: string, ...args: unknown[]) => void;
  }
}

const FUNNEL = ["page_view", "tool_open", "task_start", "tool_job", "task_error", "export"] as const;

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
    (window as Window & { shipsiteRecord?: typeof record }).shipsiteRecord = record;
    // The measurement kit posts task_start when data-state moves idle → working.
    // This page does not mount that kit, so the same rule runs here. Nested
    // frames share one run: one play records "used the tool" once.
    type Run = { state: string; open: boolean; started: number };
    const runs = new Map<string, Run>();
    const reportFrame = (node: Element) => {
      const state = (node.getAttribute("data-state") || "idle").trim().toLowerCase();
      const toolId = node.getAttribute("data-capability") || "tool";
      const run = runs.get(toolId) ?? { state: "idle", open: false, started: 0 };
      if (run.state === state) return;
      const before = run.state;
      run.state = state;
      runs.set(toolId, run);
      if (state === "working" && before !== "working") {
        run.started += 1;
        run.open = true;
        // One page load records "used the tool" once. A later play is the same visit.
        if (run.started === 1) record("task_start", { tool_id: toolId });
        return;
      }
      if (state === "idle") run.open = false;
      if (!run.open || (state !== "success" && state !== "error")) return;
      run.open = false;
      record(state === "success" ? "task_complete" : "task_error", { tool_id: toolId });
    };
    const toolWatch = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        const node = mutation.target;
        if (node instanceof Element) reportFrame(node);
      }
    });
    const observeFrames = () => {
      document.querySelectorAll("[data-capability][data-operation][data-state]").forEach((node) => {
        toolWatch.observe(node, { attributes: true, attributeFilter: ["data-state"] });
        reportFrame(node);
      });
    };
    observeFrames();
    const rootWatch = new MutationObserver(observeFrames);
    rootWatch.observe(document.body, { childList: true, subtree: true });
    // The buy link is a server-rendered checkout link, so the checkout event
    // is captured here, in the same turn as the click, before the page unloads.
    const onCheckout = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[data-shipsite-checkout]");
      if (!link) return;
      record("checkout", { plan: link.getAttribute("data-product") || "", where: "pricing" });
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
      toolWatch.disconnect();
      rootWatch.disconnect();
      document.removeEventListener("click", onCheckout, true);
      document.removeEventListener("click", onExport, true);
    };
  }, []);
  return <span hidden data-shipsite-events={FUNNEL.join(" ")} />;
}
