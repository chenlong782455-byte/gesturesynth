import { SectionBlocks } from "./Copy";
import { PageShell } from "./PageShell";
import type { NativePageProps } from "./types";

export function GestureChartPage({ config, content }: NativePageProps) {
  return (
    <PageShell config={config} content={content} pageClass="chart-page">
      {content.sections.map((section) => (
        <section key={section.id} id={section.id} className="page-section">
          <h2>{section.title}</h2>
          <SectionBlocks section={section} />
        </section>
      ))}
      <p className="prose-action">
        <a className="btn" href="/#instrument">
          Play these keys
        </a>
      </p>
    </PageShell>
  );
}
