"use client";

import { FormEvent, useState } from "react";
import { Prose } from "./Copy";
import { PageShell } from "./PageShell";
import type { NativePageProps } from "./types";

export function ContactPage({ content, config }: NativePageProps) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setStatus("");
    try {
      const response = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: data.get("name"), email: data.get("email"), message: data.get("message"), path: "/contact/" }),
      });
      const result = await response.json().catch(() => ({}));
      setStatus(result.message || (result.stored ? "Your message was stored. We will reply to your email." : "The message could not be stored. Try again."));
      if (result.stored) form.reset();
    } catch {
      setStatus("The message could not be stored. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageShell config={config} content={content}>
      <figure className="page-figure">
        <img src="/images/contact-letter.png" alt="An envelope and a pen on a desk, ready for a message to the owner." width={1184} height={768} />
      </figure>
      <section id="contact-form">
        <h2>Send a message</h2>
        <form className="contact-form" data-shipsite-contact onSubmit={(event) => void submit(event)}>
          <label htmlFor="contact-name">Name</label>
          <input id="contact-name" name="name" type="text" autoComplete="name" />
          <label htmlFor="contact-email">Email for the reply</label>
          <input id="contact-email" name="email" type="email" autoComplete="email" required />
          <label htmlFor="contact-message">Message</label>
          <textarea id="contact-message" name="message" rows={6} required minLength={2} />
          <button className="primary" type="submit" disabled={busy}>{busy ? "Sending…" : "Send message"}</button>
          <p className="form-status" data-shipsite-status role="status" aria-live="polite">{status}</p>
        </form>
      </section>
      {(content.sections ?? []).map((section) => (
        <section key={section.id} id={section.id}>
          <h2>{section.title}</h2>
          {section.body ? <Prose text={section.body} /> : null}
        </section>
      ))}
    </PageShell>
  );
}
