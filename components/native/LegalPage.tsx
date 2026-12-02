import type { NativePageProps } from "./types";
import { Prose } from "./Copy";
import { PageShell } from "./PageShell";

export function LegalPage({ content, config }: NativePageProps) {
  return (
    <PageShell config={config} content={content}>
      {(content.sections ?? []).map((section) => (
        <section key={section.id ?? section.title} id={section.id}>
          <h2>{section.title}</h2>
          {section.body ? <Prose text={section.body} /> : null}
        </section>
      ))}
    </PageShell>
  );
}
