"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LastChecked, Prose, RichText, SectionBlocks } from "./Copy";
import { PageShell } from "./PageShell";
import type { NativePageProps } from "./types";

const REFUND_LINE = "Cancel anytime in the billing portal: renewal stops, and access lasts through the period already paid. Within 7 days of a charge, ask for a refund through billing support. A proportional refund if our fault blocks a paid feature you already paid for.";

const PLANS: ReadonlyArray<{
  id: string;
  name: string;
  price: string;
  period: string;
  note: string;
  cta: string;
  recommended?: boolean;
}> = [
  { id: "studio", name: "Studio", price: "Free for 7 days", period: ", then $9/month", note: "Free 120 seconds per take. Studio: 300 seconds at 48000 Hz and 16-bit, plus WAV and MIDI.", cta: "Start Studio free for 7 days, then $9/month" },
  { id: "studio-annual", name: "Studio Annual", price: "$90", period: "/year", note: "$7.50/mo, save 17%. Same Studio takes: 300 seconds, WAV and MIDI.", cta: "Get Studio annual, $90/year", recommended: true },
];

export function PricingPage({ content, config }: NativePageProps) {
  return (
    <PageShell config={config} content={content} wide pageClass="pricing-page">
      <LastChecked at="2026-12-01" />
      <figure className="section-media">
        <img src="/images/pricing-listenback.png" alt="Headphones beside a laptop after a short take." width={960} height={640} />
      </figure>
      <section id="plans" aria-labelledby="plans-title">
        <h2 id="plans-title">Plans</h2>
        <div className="plan-grid">
          {PLANS.map((plan) => (
            <article className={plan.recommended ? "plan recommended" : "plan"} key={plan.id}>
              <h3>{plan.name}</h3>
              <p className="price">
                <span>{plan.price}</span>{plan.period}
              </p>
              <p className="plan-note">{plan.note}</p>
              <p>
                <a
                  className="primary"
                  href={`/api/pay/checkout?plan=${plan.id}`}
                  data-shipsite-checkout
                  data-product={plan.id}
                >
                  {plan.cta}
                </a>
              </p>
            </article>
          ))}
        </div>
        <p className="offer-terms" data-refund-cancel>
          {REFUND_LINE}{" "}
          <a href="/refund/">Refund and cancel terms</a>
        </p>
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
                          : <td key={cell} data-term={section.table?.columns[index] ?? ""}>{index === row.cells.length - 1 && row.sourceUrl ? <a href={row.sourceUrl} rel="noopener noreferrer">{cell}</a> : cell}</td>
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
