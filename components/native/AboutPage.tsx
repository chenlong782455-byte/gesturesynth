import type { NativePageProps } from "./types";
import { LastChecked, SectionBlocks } from "./Copy";
import { PageShell } from "./PageShell";

export function AboutPage({ content, config }: NativePageProps) {
  return (
    <PageShell config={config} content={content}>
      <LastChecked at={content.schema?.["@graph"]?.[0]?.dateModified as string | undefined} />
      {(content.sections ?? []).map((section) => (
        <section key={section.id} id={section.id}>
          <h2>{section.title}</h2>
          <SectionBlocks section={section} />
        </section>
      ))}
      {content.faq?.length ? (
        <section id="faq" aria-labelledby="faq-title">
          <h2 id="faq-title">Questions</h2>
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
    </PageShell>
  );
}
