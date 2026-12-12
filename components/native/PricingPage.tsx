"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LastChecked, Prose, RichText, SectionBlocks } from "./Copy";
import { PageShell } from "./PageShell";
import type { NativePageProps } from "./types";

const REFUND_LINE = "Cancel anytime in the billing portal: renewal stops, and access lasts through the period already paid. Within 7 days of a charge, ask for a refund through billing support. A proportional refund if our fault blocks a paid feature you already paid for.";

/** Monthly Studio's first charge. Checkout applies the 7-day trial only to a
 * first-time monthly purchase. Yearly has no trial: it is $90 today. */
const MONTHLY_ENTRY = "Start Studio free for 7 days, then $9/month";
const YEARLY_ENTRY = "Start Studio yearly at $90 today, then $90 yearly";

const PLANS: ReadonlyArray<{
  id: string;
  name: string;
  price: string;
  period: string;
  note: string;
  cta: string;
  entry: string;
  recommended?: boolean;
}> = [
  {
    id: "studio",
    name: "Studio",
    price: "Free for 7 days",
    period: ", then $9/month",
    note: "Free is 120 seconds per take. Studio is 300 seconds per take at 48000 Hz and 16-bit, plus lossless WAV and editable MIDI.",
    cta: MONTHLY_ENTRY,
    entry: MONTHLY_ENTRY,
  },
  {
    id: "studio-annual",
    name: "Studio Annual",
    price: "$90",
    period: " today, then $90 yearly",
    note: "Yearly is charged $90 today and each year ($7.50/mo, 17% under $9/month). It has no free trial. Free is 120 seconds per take. Studio is 300 seconds per take at 48000 Hz and 16-bit, plus lossless WAV and editable MIDI.",
    cta: YEARLY_ENTRY,
    entry: YEARLY_ENTRY,
  },
];

export function PricingPage({ content, config }: NativePageProps) {
  return (
    <PageShell config={config} content={content}>
      <LastChecked at="2026-12-01" />
      <section id="plans" aria-labelledby="plans-title">
        <h2 id="plans-title">Plans</h2>
        <div className="plan-grid">
          {PLANS.map((plan) => (
            <article className={plan.recommended ? "plan recommended" : "plan"} key={plan.id} data-shipsite-paywall data-shipsite-moment="page" data-shipsite-offer={plan.id}>
              <h3>{plan.name}</h3>
              <p className="price" data-entry-offer={plan.entry}>
                <span>{plan.price}</span>{plan.period}
              </p>
              <p>{plan.note}</p>
              <p className="offer-terms" data-refund-cancel>
                {REFUND_LINE}{" "}
                <a href="/refund/">Refund and cancel terms</a>
              </p>
              <p>
                <a
                  className="primary"
                  href={`/api/pay/checkout?plan=${plan.id}`}
                  data-shipsite-checkout
                  data-shipsite-cta
                  data-shipsite-moment="page"
                  data-shipsite-offer={plan.id}
                  data-product={plan.id}
                >
                  {plan.cta}
                </a>
              </p>
            </article>
          ))}
        </div>
        <ResultsProof />
        <p>Sign in with Google, then subscribe. Play free now, with no account.</p>
        <p>
          <a className="secondary" href="/api/pay/portal" data-shipsite-billing-portal>
            Manage or cancel subscription
          </a>
        </p>
        <p>Ask for a refund from the refund page. A cancelled plan keeps Studio until the date already paid.</p>
      </section>
      {(content.sections ?? []).map((section) => (
        <section id={section.id} key={section.id}>
          <h2>{section.title}</h2>
          {section.body ? <Prose text={section.body} /> : null}
          {section.table?.rows.length ? (
            <div className="table-wrap">
              <table>
                <caption>{section.table.caption}</caption>
                <thead>
                  <tr>
                    {section.table.columns.map((column) => <th key={column} scope="col">{column}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {section.table.rows.map((row) => (
                    <tr key={row.recordKey ?? row.cells.join("|")}>
                      {row.cells.map((cell, index) => (
                        index === 0
                          ? <th key={cell} scope="row">{row.sourceUrl ? <a href={row.sourceUrl} rel="noopener noreferrer">{cell}</a> : cell}</th>
                          : <td key={cell}>{index === row.cells.length - 1 && row.sourceUrl ? <a href={row.sourceUrl} rel="noopener noreferrer">{cell}</a> : cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>

            </div>
          ) : null}
          {section.items?.length ? (
            <ul>{section.items.map((item) => <li key={item.title}><strong>{item.title}</strong> <RichText text={item.body} /></li>)}</ul>
          ) : null}
        </section>
      ))}
      {content.faq?.length ? (
        <section id="faq" aria-labelledby="faq-title">
          <h2 id="faq-title">Questions</h2>
          <div className="faq-list">
            {content.faq.map((item) => (
              <details key={item.question}>
                <summary>{item.question}</summary>
                <SectionBlocks section={{ id: item.question, title: item.question, body: item.answer }} />
              </details>
            ))}
          </div>
        </section>
      ) : null}
      <p><Link href="/">Play free now</Link></p>
    </PageShell>
  );
}

function ResultsProof() {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    let live = true;
    fetch("/api/_site/results", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { results?: number } | null) => {
        if (!live) return;
        const value = Number(body?.results);
        setCount(Number.isFinite(value) && value >= 0 ? value : 0);
      })
      .catch(() => { if (live) setCount(0); });
    return () => { live = false; };
  }, []);
  return (
    <p className="results-proof" data-results-7d data-count={count === null ? "" : String(count)}>
      Real results in the last 7 days: <strong>{count === null ? "…" : String(count)}</strong>. Each one is a gesture that actually sounded on this site. No reviews are shown: none have been consented.
    </p>
  );
}
