import { Card, CodeSample, TechnologyLogo } from "@railor/ui";
import { DocsHeader } from "../../../../components/docs/docs-header";
import { getSession } from "../../../../lib/auth";
import { getOrgTestKey } from "../../../../lib/org";
import { API_TIERS } from "../../../../lib/plans";
import { pageMetadata } from "../../../../lib/seo";

export const metadata = pageMetadata({
  markdown: true,
  title: "MCP Server for Payment & FX Agents",
  description: "Connect AI agents to Railor's live currency price comparisons, stablecoin off-ramps, corridor eligibility and KYC documentation over MCP.",
  path: "/docs/mcp",
});
export const dynamic = "force-dynamic";

const TOOLS: Array<[string, string]> = [
  ["compare_prices", "What arrives through each provider for an amount, with each number labelled and sourced."],
  ["stablecoin_offramps", "USDT or USDC on a network to a bank: live Indian exchange prices after fees and TDS, plus other routes."],
  ["check_provider_price", "One named provider's price, without the comparison. Free, with a daily limit."],
  ["search_corridors", "Evaluate every mapped provider against a corridor."],
  ["check_eligibility", "Ask about one provider and get the reason, not just a verdict."],
  ["search_providers", "List providers filtered by product, asset or network."],
  ["compare_providers", "Line up 2–4 providers on the same capability rows."],
  ["get_provider_capabilities", "Full normalized capability set with evidence."],
  ["get_provider_changes", "Detected changes with review status."],
  ["get_kyb_requirements", "Normalized onboarding requirements."],
  ["get_supported_countries", "Countries indexed by Railor."],
  ["get_supported_currencies", "Fiat currencies and stablecoins indexed by Railor."],
];

export default async function McpDocs() {
  const session = await getSession();
  const key = session?.organization ? await getOrgTestKey(session.organization.id, session.role) : null;
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  return (
    <>
      <DocsHeader eyebrow="Reference" title={<><TechnologyLogo name="MCP" size={34} /> Railor MCP server</>}>
        Give your assistant read-only access to Railor. Ask it to compare providers for one route and cite the source, verification date and confidence for each recommendation.
      </DocsHeader>

      <section className="space-y-3 rounded-2xl border border-[var(--color-line)] bg-[var(--color-surface)] p-5 sm:p-6">
        <h2 className="text-xl font-semibold">Try a question with a verifiable answer</h2>
        <p>Ask your assistant to find providers for an Indian business sending USDC to a recipient who needs AED in the UAE. Request a source and date next to each result.</p>
        <p>Then ask which requirements still need confirmation. If the answer treats an unknown result as eligible, inspect the tool response before using the shortlist.</p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-[20px] font-semibold">Install</h2>
        <CodeSample
          apiKey={key ?? undefined}
          variants={[
            {
              language: "claude",
              label: "Claude Code",
              code: `claude mcp add --transport http railor ${base}/api/mcp \\
  --header "Authorization: Bearer RAILOR_API_KEY"`,
            },
            {
              language: "json",
              label: "mcp.json",
              code: `{
  "mcpServers": {
    "railor": {
      "url": "${base}/api/mcp",
      "headers": { "Authorization": "Bearer RAILOR_API_KEY" }
    }
  }
}`,
            },
            {
              language: "antigravity",
              label: "Antigravity",
              code: `{
  "mcpServers": {
    "railor": {
      "serverUrl": "${base}/api/mcp",
      "headers": { "Authorization": "Bearer RAILOR_API_KEY" }
    }
  }
}`,
            },
            {
              language: "bash",
              label: "Codex",
              code: `# No key needed
codex mcp add railor --url ${base}/api/mcp

# Or, with a key for higher limits
export RAILOR_KEY=RAILOR_API_KEY
codex mcp add railor --url ${base}/api/mcp --bearer-token-env-var RAILOR_KEY`,
            },
          ]}
          caption="Use the configuration format for your client. Antigravity uses serverUrl, and Codex reads the key from an environment variable. The public tools work without a key. Developers → Set up your agent walks through each step."
        />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-[20px] font-semibold">Tools</h2>
        <Card className="divide-y divide-[var(--color-line)] p-0">
          {TOOLS.map(([name, summary]) => (
            <div key={name} className="flex flex-col gap-0.5 p-4">
              <code className="w-fit text-[13px] text-[var(--color-purple)]">{name}</code>
              <span className="text-[13px] text-[var(--color-muted)]">{summary}</span>
            </div>
          ))}
        </Card>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-[20px] font-semibold">Sign in with OAuth (ChatGPT, Claude)</h2>
        <p className="text-[14px] text-[var(--color-ink-soft)]">
          Chat apps can&apos;t send an API-key header, so Railor is also an OAuth 2.1 authorization server. In the app, add a custom
          connector with the server URL, choose OAuth, leave the client ID and secret empty, then sign in to Railor and approve. Approval
          creates a connected-app key for your workspace; revoke it under Developers → All keys to disconnect.
        </p>
        <Card className="flex flex-col gap-1 p-5 text-[13px] text-[var(--color-ink-soft)]">
          <span>Resource metadata: <code>{base}/.well-known/oauth-protected-resource/api/mcp</code></span>
          <span>Authorization server metadata: <code>{base}/.well-known/oauth-authorization-server</code></span>
          <span>Dynamic client registration: <code>{base}/oauth/register</code>; client ID metadata documents are also accepted.</span>
          <span>PKCE (S256) is required. Access tokens last an hour; refresh tokens rotate on every use. One scope: <code>prices:read</code>.</span>
        </Card>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-[20px] font-semibold">Ask your agent</h2>
        <Card className="flex flex-col gap-2 bg-[var(--color-lavender)] p-5">
          <p className="text-[14px] text-[var(--color-ink-soft)]">
            “Which mapped providers can settle USDC on Base into an AED business account for an
            Indian-incorporated entity? Show the reason and the source for each.”
          </p>
        </Card>
        <p className="text-[13px] text-[var(--color-muted)]">
          No credentials are needed: in ChatGPT or Claude, add the connector with no authentication and every tool works,
          at {API_TIERS.anonymous.perMinute} calls a minute and {API_TIERS.anonymous.perDay.toLocaleString("en-US")} a day per network address. ChatGPT and Claude call from addresses OpenAI and Anthropic publish, so their users share a larger allowance instead: {API_TIERS.agent.perMinute} a minute and {API_TIERS.agent.perDay.toLocaleString("en-US")} a day.
          An API key or an OAuth sign-in uses your workspace&apos;s speed instead: {API_TIERS.free.perMinute} a minute and{" "}
          {API_TIERS.free.perDay.toLocaleString("en-US")} a day on a free key, {API_TIERS.business.perMinute} and{" "}
          {API_TIERS.business.perDay.toLocaleString("en-US")} on Business. Every tool is free; over the limit, the tool answers with how long to wait.
        </p>
      </section>
    </>
  );
}
