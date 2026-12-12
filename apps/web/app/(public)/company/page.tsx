import Link from "next/link";
import { Card } from "@railor/ui";
import { PageHeader } from "../../../components/marketing/page-header";
import { NAME_DISAMBIGUATION, pageMetadata } from "../../../lib/seo";
import { COUNTRY_PAGE_COUNT } from "../../../lib/coverage-counts";

export const metadata = pageMetadata({
  title: "About Railor",
  description: `Railor compares international money transfers across ${COUNTRY_PAGE_COUNT} countries. See how it checks fees, exchange rates and the amount your recipient gets.`,
  path: "/company",
});

export default function CompanyPage() {
  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <PageHeader eyebrow="What is Railor?" title="Railor compares the cost of sending money abroad.">
        <p>
          Railor is a free international money transfer comparison tool. It tracks more than 400 providers
          worldwide. Enter your amount and currencies to compare banks, transfer apps and stablecoin routes.
          The options you see depend on the countries, amount and type of payment.
        </p>
        <p>
          <Link href="/docs/pricing">Price sources</Link> include live quotes, published fees and dated estimates.
          Freelancers can check invoice payouts. <Link href="/business">Business teams</Link> can compare
          payroll costs by employee and reconcile payouts against bank statements.
        </p>
        <p>{NAME_DISAMBIGUATION}</p>
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          ["Normalized", "One schema across countries, entities, assets, networks, products, requirements and limits."],
          ["Evidenced", "Source, retrieval time, verification time and a decaying confidence score on every claim."],
          ["Monitored", "Snapshots and diffs, with material changes held for human review."],
        ].map(([title, body]) => (
          <Card key={title} className="flex flex-col gap-1.5 p-5">
            <p className="font-display text-[16px] font-semibold tracking-[-0.02em]">{title}</p>
            <p className="text-[13px] leading-relaxed text-[var(--color-muted)]">{body}</p>
          </Card>
        ))}
      </div>

      <Card className="flex flex-col gap-3 bg-[var(--color-lavender)] p-6">
        <p className="text-[16px] font-medium text-[var(--color-purple-deep)]">
          It is better for Railor to say “unknown” than to confidently provide incorrect financial
          infrastructure information.
        </p>
        <p className="text-[13.5px] text-[var(--color-ink-soft)]">
          That principle outranks every other product decision here, including the ones that would
          make a demo look better.
        </p>
        <Link href="/company/trust" className="text-[13.5px] font-medium text-[var(--color-purple)]">
          How we handle data and claims →
        </Link>
      </Card>
    </div>
  );
}
