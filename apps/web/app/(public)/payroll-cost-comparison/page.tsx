import { SeoLanding } from "../../../components/marketing/seo/seo-landing";
import { seoPage } from "../../../lib/seo-pages";
import { pageMetadata } from "../../../lib/seo";

const page = seoPage("payroll-cost-comparison");
export const metadata = pageMetadata({ title: page.title, description: page.description, path: page.path, markdown: true });

export default function Page() {
  return <SeoLanding page={page} />;
}
