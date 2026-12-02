import type { NativePageProps } from "./types";
import { Prose } from "./Copy";
import { PageShell } from "./PageShell";

export function AboutPage({ content, config }: NativePageProps) {
  return (
    <PageShell config={config} content={content}>
      {(content.sections ?? []).map((section) => (
        <section key={section.id} id={section.id}>
          <h2>{section.title}</h2>
          {section.body ? <Prose text={section.body} /> : null}
        </section>
      ))}
    </PageShell>
  );
}
