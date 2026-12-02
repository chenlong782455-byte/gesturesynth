import Link from "next/link";
import { LastChecked, Prose, RichText } from "./Copy";
import { PageShell } from "./PageShell";
import { createElement } from "react";
import type { NativePageProps } from "./types";

const PLANS: ReadonlyArray<{
  id: string;
  name: string;
  price: string;
  period: string;
  note: string;
  recommended?: boolean;
}> = [
  { id: "studio", name: "Studio", price: "$9", period: "/ month", note: "For the month you are making." },
  { id: "studio-annual", name: "Studio Annual", price: "$90", period: "/ year", note: "Two months free compared with paying monthly.", recommended: true },
];

export function PricingPage({ content, config }: NativePageProps) {
  return (
    <PageShell config={config} content={content}>
      <LastChecked at="2026-12-01" />
      <section id="plans" aria-labelledby="plans-title">
        <h2 id="plans-title">Plans</h2>
        <div className="plan-grid">
          {PLANS.map((plan) => (
            <article className={plan.recommended ? "plan recommended" : "plan"} key={plan.id}>
              <h3>{plan.name}</h3>
              <p className="price"><span>{plan.price}</span> {plan.period}</p>
              <p>{plan.note}</p>
              <p className="plan-soon">Coming soon</p>
            </article>
          ))}
        </div>
        <p>Paid plans are not on sale yet. Play free now, with no account.</p>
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
              {section.table.lastCheckedAt ? (
                <p className="checked">
                  {createElement("shipsite-updated", { dateModified: section.table.lastCheckedAt.slice(0, 10) },
                    <time dateTime={section.table.lastCheckedAt}>
                      Last updated {section.table.lastCheckedAt.slice(0, 10)}
                    </time>)}
                </p>
              ) : null}
            </div>
          ) : null}
          {section.items?.length ? (
            <ul>{section.items.map((item) => <li key={item.title}><strong>{item.title}</strong> <RichText text={item.body} /></li>)}</ul>
          ) : null}
        </section>
      ))}
      <p><Link href="/">Play free now</Link></p>
    </PageShell>
  );
}
