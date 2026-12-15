import Link from "next/link";
import type { NativePageProps } from "./types";
import { SectionBlocks } from "./Copy";
import { PageShell } from "./PageShell";

export function GestureSynthTutorialPage({ content, config }: NativePageProps) {
  return (
    <PageShell config={config} content={content} pageClass="guide-tutorial">
      <ol className="tutorial-index">
        {(content.sections ?? []).map((section, index) => (
          <li key={section.id}>
            <a href={`#${section.id}`}>
              <span>{String(index + 1).padStart(2, "0")}</span> {section.title}
            </a>
          </li>
        ))}
      </ol>
      {(content.sections ?? []).map((section, index) => (
        <section key={section.id} id={section.id}>
          <p className="eyebrow">Step {String(index + 1).padStart(2, "0")}</p>
          <h2>{section.title}</h2>
          <SectionBlocks section={section} />
        </section>
      ))}
      {content.faq?.length ? (
        <section id="questions">
          <h2>Before you leave the tutorial</h2>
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
        <p>Play the same four beats on the instrument. The keys and Record are there, not on this page.</p>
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
