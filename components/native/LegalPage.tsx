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
      {content.h1 === "Privacy Policy" ? (
        <figure className="page-figure">
          <img src="/images/privacy-on-device.png" alt="A laptop on a desk with the camera covered and a notebook closed beside it." width={1184} height={768} />
        </figure>
      ) : content.h1 === "Terms of Service" ? (
        <figure className="page-figure">
          <img src="/images/terms-agreement.png" alt="A closed notebook and a pen on a wooden desk beside a small lamp." width={1184} height={768} />
        </figure>
      ) : (
        <figure className="page-figure">
          <img src="/images/refund-receipt.png" alt="A folded receipt and a pen on a desk, the kind of record a refund starts from." width={1184} height={768} />
        </figure>
      )}
      {(content.sections ?? []).map((section) => (
        <section key={section.id ?? section.title} id={section.id}>
          <h2>{section.title}</h2>
          <SectionBlocks section={section} />
        </section>
      ))}
    </PageShell>
  );
}
