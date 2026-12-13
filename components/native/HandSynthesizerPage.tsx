import Link from "next/link";
import type { NativePageProps } from "./types";
import { SectionBlocks } from "./Copy";
import { PageShell } from "./PageShell";

export function HandSynthesizerPage({ content, config }: NativePageProps) {
  return (
    <PageShell config={config} content={content} pageClass="guide-hand">
      {(content.sections ?? []).map((section) => (
        <section key={section.id} id={section.id}>
          <h2>{section.title}</h2>
          <SectionBlocks section={section} />
        </section>
      ))}
      {content.faq?.length ? (
        <section id="questions">
          <h2>Questions about the hand synthesizer</h2>
          <div className="faq-list">
            {content.faq.map((item) => (
              <details key={item.question}>
                <summary>{item.question}</summary>
                <SectionBlocks section={{ id: item.question, title: item.question, body: item.answer }} />
              </details>
            ))}
          </div>
        </section>
      ) : null}
      <section id="play" className="page-close">
        <p>Wide keys, narrow keys, and the optional camera are on the instrument.</p>
        {(content.ctas ?? []).map((cta) => (
          <p key={cta.href}>
            <Link className={cta.primary ? "btn tonal" : "btn"} href={cta.href}>
              {cta.label}
            </Link>
          </p>
        ))}
      </section>
    </PageShell>
  );
}
