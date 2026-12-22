"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Prose, RichText, SectionBlocks } from "./Copy";
import { PageShell } from "./PageShell";
import type { NativePageProps } from "./types";

const REFUND_LINE = "Cancel anytime in the billing portal: renewal stops, and access lasts through the period already paid. Within 7 days of a charge, ask for a refund through billing support. A proportional refund if our fault blocks a paid feature you already paid for.";

const PLANS = {
  month: {
    id: "studio",
    name: "Studio",
    price: "$9",
    period: "/month",
    intro: "7 days free for new customers, then $9/month.",
    quota: "300 seconds per take at 48000 Hz, 16-bit.",
    // The take length, sample rate, and new-customer start are said once, on these cards.
    points: ["Lossless WAV export", "Editable MIDI note events", "Same chord and melody instrument"],
    cta: "Start Studio free for 7 days, then $9/month",
  },
  year: {
    id: "studio-annual",
    name: "Studio Annual",
    price: "$90",
    period: "/year",
    intro: "$7.50/month, save 17%.",
    quota: "Same take length and file quality as monthly Studio.",
    points: ["Lossless WAV export", "Editable MIDI note events", "Same chord and melody instrument"],
    cta: "Get Studio annual, $90/year",
  },
} as const;

export function PricingPage({ content, config }: NativePageProps) {
  return (
    <PageShell config={config} content={content} wide pageClass="pricing-page">
      <section id="plans" aria-labelledby="plans-title">
        <h2 id="plans-title" className="visually-hidden">Plans</h2>
        {/* Radios live in this wrap so the shared period rule shows only the
            checked set. Monthly is checked in the HTML, so first paint is the
            Studio monthly checkout link. Both cards stay in the markup. */}
        <div className="ss-plans-wrap">
          <fieldset className="ss-plan-periods">
            <legend className="visually-hidden">Billing period</legend>
            <label>
              <input type="radio" name="ss-billing" value="month" defaultChecked />
              Monthly
            </label>
            <label>
              <input type="radio" name="ss-billing" value="year" />
              Yearly
            </label>
          </fieldset>
          <div className="plan-grid">
          <article className="plan">
            <h3>Free</h3>
            <p className="price"><span>$0</span></p>
            <p className="plan-note">120 seconds per take. Play, replay, and download local audio.</p>
            <ul>
              <li>Chords and melodies on this device</li>
              <li>Replay a take</li>
              <li>Compressed webm download</li>
            </ul>
            <p><Link className="btn" href="/">Play free now</Link></p>
          </article>
          {(["month", "year"] as const).map((period) => {
            const studio = PLANS[period];
            return (
              <article className="plan recommended" data-billing={period} key={studio.id}>
                <p className="mark">Most popular</p>
                <h3>{studio.name}</h3>
                <p className="price"><span>{studio.price}</span>{studio.period}</p>
                <p className="plan-note">{studio.intro} {studio.quota}</p>
                <ul>
                  {studio.points.map((point) => <li key={point}>{point}</li>)}
                </ul>
                <p>
                  <a
                    className="btn primary"
                    href={`/api/pay/checkout?plan=${studio.id}`}
                    data-shipsite-checkout
                    data-product={studio.id}
                  >
                    {studio.cta}
                  </a>
                </p>
              </article>
            );
          })}
          </div>
        </div>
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
      <figure className="section-media">
        <img src="/images/pricing-listenback.png" alt="Headphones beside a laptop after a short take." width={960} height={640} />
      </figure>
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
