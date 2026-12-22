import Link from "next/link";
import { Section } from "../Layout";
import type { NativePageProps } from "./types";
import { Instrument } from "./Instrument";
import { LastChecked, SectionBlocks } from "./Copy";
import { SiteChrome } from "./SiteChrome";

export function HomePage({ content, config }: NativePageProps) {
  const sections = content.sections ?? [];
  const faq = content.faq ?? [];
  const graph = content.schema?.["@graph"];
  const modified =
    (Array.isArray(graph) && (graph[0] as { dateModified?: string } | undefined)?.dateModified) ||
    "2026-12-01";
  return (
    <SiteChrome config={config}>
    <main>
      <div className="home-native">
      <section className="home-hero" aria-labelledby="home-title">
        <h1 id="home-title">{content.h1}</h1>
        <Instrument />
        <div className="home-hero-copy">
          {content.heroText ? <SectionBlocks section={{ id: "hero", title: "", body: content.heroText }} /> : null}
        </div>
        {content.ctas?.length ? (
          <div className="hero-ctas">
            {content.ctas.map((cta) => (
              <Link key={cta.href} href={cta.href} className={cta.primary ? "btn primary" : "btn"}>
                {cta.label}
              </Link>
            ))}
          </div>
        ) : null}
        <LastChecked at={modified} />
      </section>
      </div>
      {sections.map((section, index) => section.id === "one-result-you-can-check" ? (
        <Section
          id="one-result-you-can-check"
          key={section.id}
          title={section.title}
          aside={
            <table>
              <caption>Worked check: C major</caption>
              <tbody>
                <tr>
                  <th scope="row">Key</th>
                  <td>C major</td>
                </tr>
                <tr>
                  <th scope="row">Chord</th>
                  <td>C4 E4 G4</td>
                </tr>
                <tr>
                  <th scope="row">Melody</th>
                  <td>E4</td>
                </tr>
                <tr>
                  <th scope="row">Release</th>
                  <td>Stops the sound</td>
                </tr>
              </tbody>
            </table>
          }
        >
          <SectionBlocks section={{ ...section, title: "" }} />
        </Section>
      ) : (
        <section className={`home-section home-section-${section.id ?? index}`} id={section.id} key={section.id ?? index}>
          <div className="section-heading">
            <p className="section-number">{String(index + 1).padStart(2, "0")}</p>
            <h2>{section.title}</h2>
          </div>
          {index === 0 ? (
            <figure className="path-map" aria-label="Three ways the same chord and note start">
              <div><strong>Keys</strong><span>Wide holds a chord. Narrow adds one note.</span></div>
              <div><strong>Touch</strong><span>The same pads, held until you lift.</span></div>
              <div><strong>Camera</strong><span>Optional. First hand chord, second hand note.</span></div>
            </figure>
          ) : null}
          {section.id === "play-again" ? (
            <>
              <SectionBlocks section={{ ...section, steps: [] }} />
              <a className="text-link" href="#instrument">{section.steps?.[0]?.body}</a>
            </>
          ) : (
            <SectionBlocks section={section} />
          )}
          {section.id === "first-chords" ? (
            <>
            <figure className="section-media">
              <img src="/images/phone-thumb-chord.png" alt="A thumb presses a wide on-screen key on a phone in daylight." width={960} height={640} />
              <figcaption>Touch can hold a chord before any camera prompt.</figcaption>
            </figure>
            <figure className="key-map" aria-label="Wide and narrow keys">
              <svg viewBox="0 0 360 88" role="img">
                <title>Keybed: wide chord keys and narrow note keys.</title>
                <rect x="8" y="12" width="168" height="64" rx="8" />
                <rect x="184" y="28" width="168" height="48" rx="8" />
                <text x="92" y="48">Wide · chord</text>
                <text x="268" y="56">Narrow · note</text>
              </svg>
              <figcaption>The keybed on this page: wide keys and narrow keys.</figcaption>
            </figure>
            </>
          ) : null}
          {section.id === "gesture-controls" ? (
            <>
            <figure className="section-media">
              <img src="/images/two-hands-jobs.png" alt="One open hand and one pinching hand above a laptop." width={1280} height={720} />
              <figcaption>One hand holds the chord. The other adds the note.</figcaption>
            </figure>
            <figure className="hand-map" aria-label="Two hands, two jobs">
              <svg viewBox="0 0 360 88" role="img">
                <title>One hand holds the chord. The other adds a note.</title>
                <circle cx="90" cy="44" r="28" />
                <circle cx="270" cy="44" r="22" />
                <text x="90" y="48">Chord</text>
                <text x="270" y="48">Note</text>
              </svg>
              <figcaption>One hand holds the chord. The other adds a note.</figcaption>
            </figure>
            </>
          ) : null}
          {section.id === "camera-and-sound" ? (
            <>
            <figure className="section-media">
              <img src="/images/camera-stays.png" alt="A hand covers a laptop camera in a small room." width={960} height={640} />
              <figcaption>Leaving camera mode closes the track.</figcaption>
            </figure>
            <figure className="stay-map" aria-label="What stays on this device">
              <svg viewBox="0 0 360 72" role="img">
                <title>Camera, tracking, and the take stay in this browser.</title>
                <rect x="8" y="12" width="100" height="48" rx="8" />
                <rect x="130" y="12" width="100" height="48" rx="8" />
                <rect x="252" y="12" width="100" height="48" rx="8" />
                <text x="58" y="40">Camera</text>
                <text x="180" y="40">Hands</text>
                <text x="302" y="40">Take</text>
              </svg>
              <figcaption>Camera, tracking, and the take stay in this browser.</figcaption>
            </figure>
            </>
          ) : null}
        </section>
      ))}
      <div className="home-native">
      {faq.length ? (
        <section className="home-section home-faq" id="faq">
          <div className="section-heading"><p className="section-number">06</p><h2>Questions from the bench</h2></div>
          <div className="faq-list">
            {faq.map((item) => (
              <details key={item.question}>
                <summary>{item.question}</summary>
                <SectionBlocks section={{ id: item.question, title: item.question, body: item.answer }} />
              </details>
            ))}
          </div>
        </section>
      ) : null}
      <section className="home-section home-close" id="play-again-close">
        <p>The keys are still on this page.</p>
        <figure className="section-media section-media-quiet">
          <img src="/images/wide-key-held.png" alt="A hand holds a wide practice key while a narrower key beside it is lit." width={960} height={640} />
        </figure>
        <a className="text-link" href="#instrument">Play chord and note</a>
      </section>
      </div>
    </main>
    </SiteChrome>
  );
}
