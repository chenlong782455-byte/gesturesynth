import Link from "next/link";
import { createElement, type ReactNode } from "react";
import type { PageSection, PageTable } from "../../lib/content";

/** Render approved copy that may contain markdown links. Text is never rewritten. */
export function RichText({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)]+)\)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let i = 0;
  while ((match = re.exec(text))) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    const href = match[2];
    const label = match[1];
    if (href.startsWith("/")) {
      parts.push(
        <Link key={i} href={href}>
          {label}
        </Link>,
      );
    } else {
      parts.push(
        <a key={i} href={href} rel="noopener noreferrer">
          {label}
        </a>,
      );
    }
    last = match.index + match[0].length;
    i += 1;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

const LINK_ONLY = /^\s*\[[^\]]+\]\([^)]+\)\s*$/;

/** A paragraph whose only content is a markdown link is a call to action, not
 *  a sentence with a link inside it. Render the link on its own so the reading
 *  block stays prose. */
export function Prose({ text }: { text: string }) {
  const blocks = text.split(/\n\n+/);
  return (
    <>
      {blocks.map((block, i) => {
        const only = block.match(LINK_ONLY);
        if (only) {
          return (
            <div key={i} className="prose-action">
              <RichText text={block.trim()} />
            </div>
          );
        }
        return (
          <p key={i}>
            <RichText text={block} />
          </p>
        );
      })}
    </>
  );
}

function SourceLink({ href, label }: { href: string; label: string }) {
  const external = /^https?:/i.test(href);
  if (href.startsWith("/")) {
    return <Link href={href}>{label}</Link>;
  }
  return (
    <a href={href} rel={external ? "noopener noreferrer" : undefined}>
      {label}
    </a>
  );
}

function SectionTable({ table }: { table: PageTable }) {
  return (
    <div className="table-wrap">
      <table>
        {table.caption ? <caption>{table.caption}</caption> : null}
        <thead>
          <tr>
            {table.columns.map((column) => (
              <th key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row) => (
            <tr key={row.recordKey ?? row.cells.join("|")}>
              {row.cells.map((cell, index) =>
                index === 0 ? (
                  <th key={`${cell}-${index}`} scope="row">
                    {row.sourceUrl ? <SourceLink href={row.sourceUrl} label={cell} /> : cell}
                  </th>
                ) : (
                  <td key={`${cell}-${index}`} data-term={table.columns[index] ?? ""}>
                    {index === row.cells.length - 1 && row.sourceUrl ? (
                      <SourceLink href={row.sourceUrl} label={cell} />
                    ) : (
                      cell
                    )}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {table.lastCheckedAt ? (
        <p className="checked">
          <time dateTime={table.lastCheckedAt}>Checked {table.lastCheckedAt.slice(0, 10)}</time>
        </p>
      ) : null}
    </div>
  );
}

/** Body, steps, items, and table rows from approved copy, including every
 *  markdown link and each row's sourceUrl. A table lands after the first
 *  paragraph so a scanning visitor meets it inside the text, not after it. */
export function SectionBlocks({ section }: { section: PageSection }) {
  const paragraphs = section.body ? section.body.split(/\n\n+/) : [];
  const lead = paragraphs[0] ?? "";
  const rest = paragraphs.slice(1).join("\n\n");
  return (
    <>
      {lead ? <Prose text={lead} /> : null}
      {section.table?.rows.length ? <SectionTable table={section.table} /> : null}
      {rest ? <Prose text={rest} /> : null}
      {section.steps?.length ? (
        <ol className={section.steps.length >= 3 ? "steps-list steps-scan" : "steps-list"}>
          {section.steps.map((step, stepIndex) => (
            <li key={`${step.title}-${stepIndex}`}>
              <span>{String(stepIndex + 1).padStart(2, "0")}</span>
              <div>
                <h3>{step.title}</h3>
                <Prose text={step.body} />
              </div>
            </li>
          ))}
        </ol>
      ) : null}
      {section.items?.length ? (
        <ul className="item-list">
          {section.items.map((item) => (
            <li key={item.title}>
              <strong>{item.title}</strong> <RichText text={item.body} />
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}

/** Visible last-updated marker. Strategy asks for time[dateModified]. */
export function LastChecked({ at }: { at?: string }) {
  const value = at && at.length >= 10 ? at.slice(0, 10) : "2026-12-01";
  return (
    <p className="checked">
      {createElement("shipsite-updated", { dateModified: value },
        <time dateTime={value}>Last updated {value}</time>)}
    </p>
  );
}
