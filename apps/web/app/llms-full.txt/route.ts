import { agentGuidanceLines, developerResourceLines } from "../../lib/agent-discovery";
import { COUNTRY_SEO_PAGES, countrySeoPath } from "../../lib/country-seo";
import { GUIDES } from "../../lib/guides/catalog";
import { GUIDE_CONTENT } from "../../lib/guides/content";
import { stripGuideMarkup } from "../../lib/guides/schema";
import { SEO_PAGES } from "../../lib/seo-pages";
import { NAME_DISAMBIGUATION, SITE_DESCRIPTION, SITE_NAME, absoluteUrl, siteOrigin } from "../../lib/seo";
import { coverageCountLines } from "../../lib/coverage-count-notes";
import { PRICING_SUMMARY } from "../../lib/pricing-answers";

/** Full Markdown/plain-text knowledge digest of Railor's guides, corridors, FAQs, and citations for AI search engines. */
export function GET() {
  const origin = siteOrigin();
  const lines: string[] = [
    `# ${SITE_NAME} — Full Knowledge & Corridor Index`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    NAME_DISAMBIGUATION,
    "",
    `[About Railor](${absoluteUrl("/company")}) describes the comparison service. Railor tracks 400+ providers worldwide. Coverage varies by route. Prices include live quotes, published fees and dated estimates.`,
    `[Railor for business](${absoluteUrl("/business")}) covers multi-country payroll pricing and payment reconciliation. Freelancers can also check invoice payouts.`,
    "",
    `Canonical origin: ${origin}`,
    `Summary index: ${absoluteUrl("/llms.txt")}`,
    `Markdown library: ${absoluteUrl("/markdown/index.md")}`,
    `[Pricing](${absoluteUrl("/pricing")}): ${PRICING_SUMMARY}`,
    `Sitemap: ${absoluteUrl("/sitemap.xml")}`,
    "",
    ...coverageCountLines(),
    "",
    ...agentGuidanceLines(),
    "",
    "## Developer quickstart",
    `POST ${origin}/v1/corridors/search`,
    "Authorization: Bearer RAILOR_API_KEY",
    "Content-Type: application/json",
    "",
    '~~~json',
    '{"entity_country":"IN","destination_country":"AE","asset":"USDC","destination_currency":"AED","customer_type":"business"}',
    '~~~',
    "This search moves no funds. Read counts for the breakdown and data for provider eligibility. Treat unknown as insufficient evidence. Check additional requirements before recommending a provider.",
    `Schema: ${origin}/openapi.json`,
    "For hosted checkout, use the separate Railor Pay API at https://pay.railor.xyz/docs.",
    "",
    `## Editorial Transfer & Compliance Guides (${GUIDES.length} Guides)`,
  ];

  for (const guide of GUIDES) {
    const content = GUIDE_CONTENT[guide.slug];
    lines.push(
      "",
      `### ${guide.title}`,
      `URL: ${absoluteUrl(`/guides/${guide.slug}`)}`,
      `Verified: ${guide.updated} | Topic: ${guide.topic} | Route: ${guide.route.label}`,
      guide.summary,
    );

    if (content?.takeaways?.length) {
      lines.push("", "Key takeaways:");
      for (const item of content.takeaways) {
        lines.push(`- ${stripGuideMarkup(item)}`);
      }
    }

    if (content?.sections?.length) {
      lines.push("", "Topics covered:");
      for (const section of content.sections) {
        lines.push(`- ${section.heading}`);
      }
    }

    if (content?.faq?.length) {
      lines.push("", "FAQ:");
      for (const item of content.faq) {
        lines.push(`- Q: ${item.q}`);
        lines.push(`  A: ${stripGuideMarkup(item.a)}`);
      }
    }

    if (content?.sources?.length) {
      lines.push("", "Sources:");
      for (const src of content.sources) {
        lines.push(`- ${src.label}: ${src.url}`);
      }
    }
  }

  lines.push("", `## Core Comparison Pages (${SEO_PAGES.length} Pages)`);
  for (const page of SEO_PAGES) {
    lines.push(
      "",
      `### ${page.title}`,
      `URL: ${absoluteUrl(page.path)}`,
      `Verified: ${page.updated}`,
      page.description,
    );
    if (page.faq.length) {
      lines.push("FAQ:");
      for (const item of page.faq) {
        lines.push(`- Q: ${item.q}`);
        lines.push(`  A: ${item.a}`);
      }
    }
  }

  lines.push("", `## Supported Destination Country Corridors (${COUNTRY_SEO_PAGES.length} Countries)`);
  for (const country of COUNTRY_SEO_PAGES) {
    lines.push(
      `- ${country.name} (${country.from} -> ${country.currency}, ${country.regionLabel}, verified ${country.updated}): ${absoluteUrl(countrySeoPath(country.slug))}`,
    );
  }

  lines.push("", ...developerResourceLines());

  return new Response(`${lines.join("\n")}\n`, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
