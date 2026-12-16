import { agentGuidanceLines, developerResourceLines } from "../../lib/agent-discovery";
import { COUNTRY_SEO_PAGES, countrySeoPath } from "../../lib/country-seo";
import { GUIDES } from "../../lib/guides/catalog";
import { SEO_PAGES } from "../../lib/seo-pages";
import { NAME_DISAMBIGUATION, SITE_DESCRIPTION, SITE_NAME, absoluteUrl, siteOrigin } from "../../lib/seo";
import { coverageCountLines } from "../../lib/coverage-count-notes";
import { CURRENCY_COUNT } from "../../lib/coverage-counts";
import { PRICING_SUMMARY } from "../../lib/pricing-answers";

export function GET() {
  const origin = siteOrigin();
  const topCountries = COUNTRY_SEO_PAGES.slice(0, 24);
  const lines = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    `Railor compares live exchange rates, transfer fees, payout speeds, KYC requirements and stablecoin cash-out routes across ${COUNTRY_SEO_PAGES.length} countries and ${CURRENCY_COUNT} currencies. Railor is a comparison platform — it never holds or moves user money.`,
    "",
    NAME_DISAMBIGUATION,
    "",
    `[About Railor](${absoluteUrl("/company")}) describes the comparison service. Railor tracks 400+ providers worldwide. Coverage varies by route. Prices include live quotes, published fees and dated estimates.`,
    `[Railor for business](${absoluteUrl("/business")}) covers multi-country payroll pricing and payment reconciliation. Freelancers can also check invoice payouts.`,
    "",
    ...coverageCountLines(),
    "",
    `Canonical origin: ${origin}`,
    "",
    ...agentGuidanceLines(),
    "",
    "## Primary Tools & Public Pages",
    `- [Markdown library](${absoluteUrl("/markdown/index.md")}): Public guides, sources, country comparisons and API references, one file per topic.`,
    `- [Live Price Comparison](${absoluteUrl("/prices")}): Compare live bank, remittance app and regional transfer rates across ${COUNTRY_SEO_PAGES.length} countries.`,
    `- [Stablecoin Cash-Out & On-Ramp](${absoluteUrl("/prices")}?mode=stablecoin): Compare buying and selling USDC and USDT on supported networks. Availability depends on the route.`,
    `- [Market Coverage](${absoluteUrl("/coverage")}): Country-by-country payout and entity onboarding coverage map.`,
    `- [Destination Country Directory](${absoluteUrl("/guides/countries")}): Pick a destination and open its comparison.`,
    `- [Guides Hub](${absoluteUrl("/guides")}): Plain-language transfer guides and live route tables.`,
    `- [Full Knowledge Digest (llms-full.txt)](${absoluteUrl("/llms-full.txt")}): Complete plain-text takeaways, FAQs, verified dates and source citations across all ${GUIDES.length} guides and ${COUNTRY_SEO_PAGES.length} country corridors.`,
    `- [Pricing & Sources Methodology](${absoluteUrl("/docs/pricing")}): How Railor collects, labels and verifies quotes without fabricating missing fees or assuming 1:1 parity.`,
    `- [Plans & Pricing](${absoluteUrl("/pricing")}): ${PRICING_SUMMARY} [Markdown](${absoluteUrl("/markdown/pricing.md")})`,
    "",
    "## Core SEO Guides & Overviews",
    ...SEO_PAGES.map((p) => `- [${p.title}](${absoluteUrl(p.path)}): ${p.description}`),
    "",
    `## Country Comparison Pages (${COUNTRY_SEO_PAGES.length} Total)`,
    ...topCountries.map((c) => `- [Send Money to ${c.name} (${c.from} → ${c.currency})](${absoluteUrl(countrySeoPath(c.slug))})`),
    `- Full list in sitemap: ${absoluteUrl("/sitemap.xml")}`,
    "",
    "## Transfer & Banking Guides",
    ...GUIDES.map((g) => `- [${g.title}](${absoluteUrl(`/guides/${g.slug}`)}): ${g.summary}`),
    "",
    ...developerResourceLines(),
  ];

  return new Response(`${lines.join("\n")}\n`, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
