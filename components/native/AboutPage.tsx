import type { NativePageProps } from "./types";
import { LastChecked, SectionBlocks } from "./Copy";
import { PageShell } from "./PageShell";

export function AboutPage({ content, config }: NativePageProps) {
  return (
    <PageShell config={config} content={content}>
      <LastChecked at={content.schema?.["@graph"]?.[0]?.dateModified as string | undefined} />
      <figure className="page-figure">
        <img src="/images/about-browser-instrument.png" alt="A laptop on a desk with a pair of headphones, the instrument running in the browser." width={1184} height={768} />
      </figure>
      {(content.sections ?? []).map((section) => (
        <section key={section.id} id={section.id}>
          <h2>{section.title}</h2>
          <SectionBlocks section={section} />
        </section>
      ))}
    </PageShell>
  );
}
