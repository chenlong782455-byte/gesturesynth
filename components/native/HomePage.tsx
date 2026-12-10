import Link from "next/link";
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
    <main className="home-native">
      <section className="home-hero" aria-labelledby="home-title">
        <div className="home-hero-copy">
          <p className="eyebrow">GESTURESYNTH · FREE IN YOUR BROWSER</p>
          <h1 id="home-title">{content.h1}</h1>
          {content.heroText ? <SectionBlocks section={{ id: "hero", title: "", body: content.heroText }} /> : null}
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
        </div>
        <Instrument />
      </section>
      <figure className="page-figure page-figure-band">
        <img src="/images/wide-key-held.png" alt="A hand holds a wide key while the other plays a narrow key beside it." width={1184} height={864} />
      </figure>
      {sections.map((section, index) => (
        <section className={`home-section home-section-${section.id ?? index}`} id={section.id} key={section.id ?? index}>
          <div className="section-heading">
            <p className="section-number">{String(index + 1).padStart(2, "0")}</p>
            <h2>{section.title}</h2>
          </div>
          {section.id === "first-chords" ? (
            <figure className="page-figure">
              <img src="/images/phone-thumb-chord.png" alt="A thumb holds a chord on a phone while the other hand plays notes." width={1184} height={864} />
            </figure>
          ) : null}
          {section.id === "gesture-controls" ? (
            <figure className="page-figure">
              <img src="/images/two-hands-jobs.png" alt="Two hands over a desk: one holds a chord, the other plays notes." width={1184} height={864} />
            </figure>
          ) : null}
          {section.id === "camera-stays" ? (
            <figure className="page-figure">
              <img src="/images/camera-stays.png" alt="A laptop on a desk with the camera lens covered, the instrument still playable from the keys." width={1184} height={864} />
            </figure>
          ) : null}
          {section.id === "play-again" ? <><SectionBlocks section={{...section, steps:[]}} /><a className="text-link" href="#instrument">{section.steps?.[0]?.body}</a></> : <SectionBlocks section={section} />}
        </section>
      ))}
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
    </main>
    </SiteChrome>
  );
}
