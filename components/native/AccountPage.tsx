"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageShell } from "./PageShell";
import type { NativePageProps } from "./types";

type PlanBody = {
  signed_in?: boolean;
  paid?: boolean;
  name?: string;
  status?: string;
  recording_seconds_per_take?: number;
  formats?: string[];
  valid_until?: string | null;
};

export function AccountPage({ content, config }: NativePageProps) {
  const [plan, setPlan] = useState<PlanBody | null>(null);
  const [checkout, setCheckout] = useState("");
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    setCheckout(query.get("checkout") || "");
    fetch("/api/auth/me", { cache: "no-store" })
      .then(async (response) => (response.ok ? response.json() : null))
      .then((body) => { if (body) setPlan(body); })
      .catch(() => {});
  }, []);
  const confirmed = checkout === "success" && plan?.paid;
  return (
    <PageShell config={config} content={content}>
      <section id="subscription">
        <h2>Your subscription</h2>
        {confirmed ? (
          <p data-tool-output="plan-confirmed">Studio is active. This take can run {plan.recording_seconds_per_take} seconds, with WAV and MIDI export.</p>
        ) : checkout === "success" ? (
          <p>Payment is being confirmed. Refresh this page in a moment if the plan is not shown yet.</p>
        ) : checkout === "unconfirmed" || checkout === "missing" ? (
          <p>The payment was not confirmed. Sign in with the same Google account, then try again from pricing.</p>
        ) : (
          <p>Sign in with Google to see a subscription. The take stays on this device.</p>
        )}
        {plan?.signed_in && plan.paid ? (
          <p>{plan.name} is {plan.status}. Recording limit: {plan.recording_seconds_per_take} seconds. Formats: {(plan.formats || []).join(", ")}.</p>
        ) : null}
        <p><a className="primary" href="/api/auth/google/start?next=/account/" data-shipsite-google-login>Sign in with Google</a></p>
        <p>Compare Studio and Studio Annual, then subscribe from the pricing page. Cancel anytime in Stripe before the renewal date.</p>
        <p><a className="primary" href="/api/pay/portal" data-shipsite-portal data-shipsite-billing-portal>Manage or cancel subscription</a></p>
        <div className="prose-action"><Link href="/pricing/">Pricing page</Link></div>
      </section>
      <section id="purchase-missing">
        <h2>Missing a purchase?</h2>
        <figure className="section-media">
          <img src="/images/account-receipt.png" alt="A printed receipt beside a laptop after checkout." width={960} height={640} />
        </figure>
        <p>Sign in with the Google account you used at checkout. If the plan is still missing, use the contact form.</p>
      </section>
    </PageShell>
  );
}
