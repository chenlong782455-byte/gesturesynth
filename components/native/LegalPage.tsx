import type { NativePageProps } from "./types";
import { LastChecked, SectionBlocks } from "./Copy";
import { PageShell } from "./PageShell";

function modifiedAt(content: NativePageProps["content"]) {
  const schema = content.schema as { dateModified?: string; "@graph"?: { dateModified?: string }[] } | undefined;
  return schema?.dateModified ?? schema?.["@graph"]?.[0]?.dateModified;
}

export function LegalPage({ content, config }: NativePageProps) {
  return (
    <PageShell config={config} content={content}>
      <LastChecked at={modifiedAt(content)} />
      {(content.sections ?? []).map((section) => (
        <section key={section.id ?? section.title} id={section.id}>
          <h2>{section.title}</h2>
          <SectionBlocks section={section} />
        </section>
      ))}
    </PageShell>
  );
}
