import Link from "next/link";
import { Prose } from "./Copy";
import { PageShell } from "./PageShell";
import type { NativePageProps } from "./types";

export function AccountPage({ content, config }: NativePageProps) {
  return (
    <PageShell config={config} content={content}>
      <section id="subscription">
        <h2>Your subscription</h2>
        <p>Sign in with Google to see a subscription. The take stays on this device.</p>
        <p><a className="primary" href="/api/auth/google/start?next=/account/" data-shipsite-google-login>Sign in with Google</a></p>
        <p>Compare Studio and Studio Annual, then subscribe from the pricing page. Cancel anytime in Stripe before the renewal date.</p>
        <p><a className="primary" href="/api/pay/portal" data-shipsite-portal data-shipsite-billing-portal>Manage or cancel subscription</a></p>
        <div className="prose-action"><Link href="/pricing/">Pricing page</Link></div>
      </section>
      <section id="purchase-missing">
        <h2>Missing a purchase?</h2>
        <p>Sign in with the Google account you used at checkout. If the plan is still missing, use the contact form.</p>
      </section>
    </PageShell>
  );
}
