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
    </PageShell>
  );
}
