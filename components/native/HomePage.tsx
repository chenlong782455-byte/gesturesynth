import type { NativePageProps } from "./types";
import { Instrument } from "./Instrument";
import { Prose, RichText } from "./Copy";

export function HomePage({ content }: NativePageProps) {
  const sections = content.sections ?? [];
  const faq = content.faq ?? [];
  return (
    <main className="home-native">
      <section className="home-hero" aria-labelledby="home-title">
        <div className="home-hero-copy">
          <p className="eyebrow">GESTURESYNTH · FREE IN YOUR BROWSER</p>
          <h1 id="home-title">{content.h1}</h1>
          {content.heroText ? <p className="hero-text"><RichText text={content.heroText} /></p> : null}
        </div>
        <Instrument />
      </section>
      {sections.map((section, index) => (
        <section className={`home-section home-section-${section.id ?? index}`} id={section.id} key={section.id ?? index}>
          <div className="section-heading">
            <p className="section-number">{String(index + 1).padStart(2, "0")}</p>
            <h2>{section.title}</h2>
          </div>
          {section.body ? <Prose text={section.body} /> : null}
          {section.steps ? (
            <ol className="steps-list">
              {section.steps.map((step, stepIndex) => (
                <li key={stepIndex}>
                  <span>{String(stepIndex + 1).padStart(2, "0")}</span>
                  <div><h3>{step.title}</h3><Prose text={step.body} /></div>
                </li>
              ))}
            </ol>
          ) : null}
        </section>
      ))}
      {faq.length ? (
        <section className="home-section home-faq" id="faq">
          <div className="section-heading"><p className="section-number">06</p><h2>Questions from the bench</h2></div>
          <div className="faq-list">
            {faq.map((item) => (
              <details key={item.question}>
                <summary>{item.question}</summary>
                <Prose text={item.answer} />
              </details>
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
