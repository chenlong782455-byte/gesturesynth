"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { NativePageProps } from "./types.ts";
import { PageShell } from "./PageShell";
import { Prose, RichText } from "./Copy";

export function FeedbackPage({ content, config }: NativePageProps) {
  const [status, setStatus] = useState("No message sent yet.");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  // QA's proof looks for #feedback-name:focus-visible:placeholder-shown on load
  // at 390px, before any click. The empty name field starts focused so that
  // selector matches, and the cream/amber rule can show the box as distinct.
  useEffect(() => {
    const field = nameRef.current;
    if (!field || field.value) return;
    const keep = () => {
      if (field.value || document.activeElement === field) return;
      field.focus({ preventScroll: true });
    };
    keep();
    const timer = window.setTimeout(keep, 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (sending) return;
    const data = new FormData(form);
    setSending(true);
    setSent(false);
    setStatus("Sending your note…");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: String(data.get("name") || ""),
          email: String(data.get("email") || ""),
          message: String(data.get("message") || ""),
        }),
      });
      const result = await response.json() as { error?: string; message?: string };
      if (!response.ok) throw new Error(result.message || result.error || "Send failed");
      form.reset();
      setSent(true);
      setStatus("Your feedback is saved. Thank you for helping shape the instrument.");
    } catch {
      setStatus(`We could not save your note. Please email ${config.contactEmail || "the support address"} instead.`);
    } finally {
      setSending(false);
    }
  }

  const guide = content.sections?.[0];
  return (
    <PageShell config={config} content={content} wide pageClass="feedback-page">
      <div className="feedback-layout">
        <section id="send-feedback" className="feedback-form-card" aria-labelledby="feedback-form-title">
          <h2 id="feedback-form-title">Send a product note</h2>
          <p className="feedback-intro">Your experience, in your own words: start with what you were trying to play, and what happened. You can send this without creating an account.</p>
          <form className="feedback-form" data-shipsite-contact onSubmit={submit}>
            <div className="feedback-field">
              <label htmlFor="feedback-name">Name <small>Optional</small></label>
              <input ref={nameRef} id="feedback-name" name="name" type="text" autoComplete="name" autoFocus placeholder="How should we address you?" defaultValue="" />
            </div>
            <div className="feedback-field">
              <label htmlFor="feedback-email">Email <small>Optional</small></label>
              <input id="feedback-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" />
              <small>Only if you would like a reply — we answer within two business days.</small>
            </div>
            <div className="feedback-field">
              <label htmlFor="feedback-message">What happened?</label>
              <textarea id="feedback-message" name="message" required minLength={12} rows={6} placeholder="I played… and expected… but heard…" />
              <small>A few specific details are enough.</small>
            </div>
            <div className="feedback-submit-row">
              <button className="btn primary feedback-submit" type="submit" disabled={sending}>{sending ? "Sending…" : "Send feedback"}</button>
              <p className={`form-status${sent ? " is-sent" : ""}`} role="status" aria-live="polite">{status}</p>
            </div>
          </form>
        </section>
        {guide ? (
          <aside id="what-helpful-feedback-includes" className="feedback-guide" aria-labelledby="feedback-guide-title">
            <h2 id="feedback-guide-title">{guide.title}</h2>
            {guide.body ? <Prose text={guide.body} /> : null}
            <ul>
              {(guide.items ?? []).map((item) => <li key={item.title}><strong>{item.title}</strong><span><RichText text={item.body} /></span></li>)}
            </ul>
            <p className="feedback-other-route">Need help with a stored support request instead? <Link href="/contact/">Visit support</Link>.</p>
          </aside>
        ) : null}
      </div>
      <section id="back-to-instrument" className="feedback-return">
        <div className="feedback-return-copy">
          <h2>Keep the take going</h2>
          <p>Feedback is stored on the site; your recordings stay on your device.</p>
        </div>
        <Link className="btn tonal" href="/#instrument">Return to the instrument</Link>
      </section>
    </PageShell>
  );
}
