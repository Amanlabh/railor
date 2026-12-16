import Link from "next/link";
import { ArrowRight, Code2, Package, Zap, type LucideIcon } from "lucide-react";
import { CodeSample, TechnologyLogo, TechnologyLogoStack } from "@railor/ui";
import { DocsHeader } from "../../../components/docs/docs-header";
import { AnswerFlow, CapabilityCards } from "../../../components/docs/docs-visuals";
import { getSession } from "../../../lib/auth";
import { getOrgTestKey } from "../../../lib/org";
import { pageMetadata } from "../../../lib/seo";

export const metadata = pageMetadata({
  markdown: true,
  title: "Documentation",
  description: "Integrate Railor's global corridor eligibility, provider price comparison, API, TypeScript/Python SDKs, MCP server and CLI.",
  path: "/docs",
});
export const dynamic = "force-dynamic";

const NEXT_STEPS: Array<{ href: string; title: string; blurb: string; icon: LucideIcon }> = [
  { href: "/docs/api", title: "API reference", blurb: "Endpoints, authentication, errors.", icon: Code2 },
  { href: "/docs/mcp", title: "MCP server", blurb: "Let an agent ask the same questions.", icon: Zap },
  { href: "/docs/sdks", title: "SDKs", blurb: "Run a search in TypeScript or Python.", icon: Package },
];

export default async function DocsIndex() {
  const session = await getSession();
  const key = session?.organization ? await getOrgTestKey(session.organization.id, session.role) : null;
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  return (
    <>
      <DocsHeader eyebrow="Getting started" title="Check a payment route">
        An Indian business wants to send USDC to the UAE and have the recipient receive AED. Find out which providers support that route and what paperwork they require. This search moves no funds.
      </DocsHeader>

      <nav aria-label="Machine-readable documentation" className="flex flex-wrap gap-5 text-sm underline underline-offset-4">
        <a href="/openapi.json">OpenAPI schema</a>
        <a href="/llms.txt">AI index</a>
        <a href="/llms-full.txt">Full text</a>
        <a href="/markdown/index.md">Markdown library</a>
        <a href="https://pay.railor.xyz/docs">Railor Pay checkout docs</a>
      </nav>
      <AnswerFlow />

      <section className="flex flex-col gap-4">
        <h2 className="text-[20px] font-semibold">What you can ask</h2>
        <CapabilityCards />
      </section>

      <h2 className="text-[20px] font-semibold">Search for providers</h2>
      <p>Use a test key on your server. Replace <code>RAILOR_API_KEY</code> in the sample if you see a placeholder. Set <code>entity_country</code> to the business registration country and <code>destination_currency</code> to the currency the recipient wants.</p>

      <CodeSample
        apiKey={key ?? undefined}
        variants={[
          {
            language: "curl",
            label: "cURL",
            code: `curl ${base}/v1/corridors/search \\
  -H "Authorization: Bearer RAILOR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "entity_country": "IN",
    "destination_country": "AE",
    "asset": "USDC",
    "destination_currency": "AED",
    "customer_type": "business"
  }'`,
          },
          {
            language: "ts",
            label: "TypeScript",
            code: `const res = await fetch("${base}/v1/corridors/search", {
  method: "POST",
  headers: {
    Authorization: "Bearer RAILOR_API_KEY",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    entity_country: "IN",
    destination_country: "AE",
    asset: "USDC",
    destination_currency: "AED",
    customer_type: "business",
  }),
})

if (!res.ok) throw new Error("Railor returned " + res.status)
const { data, counts, providers_checked } = await res.json()`,
          },
          {
            language: "python",
            label: "Python",
            code: `import httpx

res = httpx.post(
    "${base}/v1/corridors/search",
    headers={"Authorization": "Bearer RAILOR_API_KEY"},
    json={
        "entity_country": "IN",
        "destination_country": "AE",
        "asset": "USDC",
        "destination_currency": "AED",
        "customer_type": "business",
    },
)
res.raise_for_status()
print(res.json()["counts"])`,
          },
        ]}
        caption={key ? "Rendered with your workspace's test key." : "Sign in to render this with your own key."}
      />

      <section className="flex flex-col gap-3">
        <h2 className="text-[20px] font-semibold">Read the result</h2>
        <p>Start with <code>counts</code>. In this example, two providers support the route and three require extra checks. Open each result in <code>data</code> to review the evidence. An unknown result means the evidence is incomplete.</p>
        <ul className="grid gap-2 text-[14px] text-[var(--color-ink-soft)] sm:grid-cols-2">
          {["A verdict per provider", "The reasons, and what would change them", "A confidence score", "Evidence, with when it was last checked"].map((item) => (
            <li key={item} className="flex items-center gap-2 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] px-3 py-2.5"><span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-orange)]" />{item}</li>
          ))}
        </ul>
        <details className="group rounded-[var(--radius-card)] border border-[var(--color-line)] bg-[var(--color-surface)] p-1 [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between rounded-xl px-3 py-2.5 text-[14px] font-semibold">See a sample response <span aria-hidden className="text-[var(--color-faint)] transition-transform duration-200 group-open:rotate-90">›</span></summary>
        <CodeSample
          variants={[
            {
              language: "json",
              label: "Response",
              code: `{
  "object": "corridor_search",
  "providers_checked": 15,
  "counts": { "supported": 2, "additional_requirements": 3, "unavailable": 10, "unknown": 0 },
  "data": [
    {
      "object": "provider_result",
      "provider": { "slug": "ironwood-settlement", "name": "Ironwood Settlement" },
      "eligibility": "supported",
      "confidence": 0.95,
      "confidence_band": "verified",
      "last_verified_at": "2026-08-17T12:24:00Z",
      "reasons": [
        {
          "code": "all_checks_passed",
          "message": "Ironwood Settlement publishes support for every dimension of this query.",
          "also_true": [],
          "would_change": []
        }
      ],
      "evidence": [
        {
          "source_url": "https://demo.railor.dev/sources/ironwood/coverage",
          "source_type": "official_docs",
          "last_verified_at": "2026-08-17T12:24:00Z",
          "confidence": 0.95
        }
      ]
    }
  ]
}`,
            },
          ]}
        />
        </details>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-[20px] font-semibold">Next</h2>
        <ul className="grid gap-3 sm:grid-cols-3">
          {NEXT_STEPS.map(({ href, title, blurb, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                className="group flex h-full flex-col gap-4 rounded-[var(--radius-card)] border border-[var(--color-line)] bg-[var(--color-surface)] p-4 transition duration-200 hover:-translate-y-0.5 hover:border-[var(--color-line-strong)] hover:shadow-[var(--shadow-lift)]"
              >
                <span className="flex h-9 w-fit min-w-9 items-center justify-center rounded-xl bg-[var(--color-sand)] px-2 text-[var(--color-orange-deep)] transition-colors group-hover:bg-[var(--color-orange)] group-hover:text-white">
                  {href === "/docs/mcp" ? <TechnologyLogo name="MCP" size={23} /> : href === "/docs/sdks" ? <TechnologyLogoStack names={["TypeScript", "Python"]} size={23} /> : <Icon size={17} strokeWidth={2} aria-hidden />}
                </span>
                <span className="flex flex-col gap-1">
                  <span className="flex items-center gap-1.5 font-display text-[16px] font-semibold tracking-[-0.02em]">
                    {title}
                    <ArrowRight
                      size={14}
                      aria-hidden
                      className="text-[var(--color-faint)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[var(--color-orange-deep)]"
                    />
                  </span>
                  <span className="text-[13px] leading-snug text-[var(--color-muted)]">{blurb}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
