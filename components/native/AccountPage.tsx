import Link from "next/link";
import { Prose } from "./Copy";
import { PageShell } from "./PageShell";
import type { NativePageProps } from "./types";

export function AccountPage({ content, config }: NativePageProps) {
  return (
    <PageShell config={config} content={content}>
      <section id="subscription">
        <h2>Your subscription</h2>
        <p>Accounts and paid plans are not on sale yet. Play free now, with no account, and the take stays on this device.</p>
        <p><Link className="primary" href="/">Play free</Link></p>
        <p>Compare what a paid plan will include. Those plans are marked Coming soon until sales open.</p>
        <div className="prose-action"><Link href="/pricing/">Pricing page</Link></div>
      </section>
      <section id="purchase-missing">
        <h2>Missing a purchase?</h2>
        <p>There is nothing to buy today. If you need help with the free instrument, use the contact form.</p>
      </section>
    </PageShell>
  );
}
