import type { PageContent } from "../../lib/content";
import type { SiteConfig } from "../../lib/site-config";

export type NativePageProps = {
  route: string;
  content: PageContent;
  config: SiteConfig;
};
