import Link from "next/link";
import { Card } from "@railor/ui";
import { PageHeader } from "../../../components/marketing/page-header";
import { JsonLd } from "../../../components/seo/json-ld";
import { aboutRailorJsonLd } from "../../../lib/seo-schema";
import { SOCIAL_LINKS } from "../../../lib/social";
import { pageMetadata } from "../../../lib/seo";
import { COUNTRY_PAGE_COUNT } from "../../../lib/coverage-counts";

export const metadata = pageMetadata({
  title: "About Railor",
  description: `Railor compares international money transfers across ${COUNTRY_PAGE_COUNT} countries. See how it checks fees, exchange rates and the amount your recipient gets.`,
  path: "/company",
});

export default function CompanyPage() {
  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <JsonLd data={aboutRailorJsonLd()} />
      <PageHeader eyebrow="About Railor" title="What is Railor?">
        <p>
          <Link href="/" className="underline">Railor</Link> is a free international money transfer comparison tool. It tracks 400+ providers
          worldwide. Enter your amount and currencies to compare banks, transfer apps and stablecoin routes.
          The options you see depend on the countries, amount and type of payment.
        </p>
        <p>
          <Link href="/docs/pricing">Price sources</Link> include live quotes, published fees and dated estimates.
          Freelancers can check invoice payouts. <Link href="/business">Business teams</Link> can compare
          payroll costs by employee and reconcile payouts against bank statements.
        </p>
        <p>Railor never holds or sends your money. You finish the transfer on the provider’s website.</p>
        <p>Railor’s official website is <Link href="/" className="underline">www.railor.xyz</Link>.
          It operates independently of the separate payments business at railor.eu.</p>
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          ["Compare a transfer", "Choose two currencies and an amount. See how much your recipient could get after fees.", "/prices"],
          ["Check coverage", "See which providers serve a country and which currencies they can pay out.", "/coverage"],
          ["Build with Railor", "Use the comparison API, SDKs or MCP server to bring price checks into your own tools.", "/docs"],
        ].map(([title, body, href]) => (
          <Card key={title} className="flex flex-col gap-1.5 p-5">
            <Link href={href!} className="font-display text-[16px] font-semibold tracking-[-0.02em] underline">{title}</Link>
            <p className="text-[13px] leading-relaxed text-[var(--color-muted)]">{body}</p>
          </Card>
        ))}
      </div>

      <Card className="flex flex-col gap-3 bg-[var(--color-lavender)] p-6">
        <h2 className="text-[16px] font-semibold">Official Railor profiles</h2>
        <div className="flex flex-wrap gap-4 text-sm underline">
          <a href={SOCIAL_LINKS.github}>GitHub</a>
          <a href={SOCIAL_LINKS.linkedin}>LinkedIn</a>
          <a href={SOCIAL_LINKS.x}>X</a>
        </div>
        <Link href="/company/trust" className="text-[13.5px] font-medium text-[var(--color-purple)]">
          How we handle data and claims →
        </Link>
      </Card>
    </div>
  );
}
