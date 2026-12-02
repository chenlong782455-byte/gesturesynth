import Link from "next/link";
import type { ReactNode } from "react";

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
