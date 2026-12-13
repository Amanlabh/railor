import { loadProviderSummaries } from "@railor/core";
import audit from "../../../../../packages/core/src/public-pricing/provider-source-audit.json";
import discovery from "../../../../../packages/core/src/public-pricing/corridor-discovery.json";
import { ConnectorCatalog } from "../../../components/app/connector-catalog";
import { buildConnectionCatalog, type ConnectionProvider } from "../../../lib/connection-catalog";
import { SelectedConnector } from "./selected-connector";
import { connectionProviderSlug, providerConnectionPath } from "../../../lib/connection-navigation";
import { requireSignedIn } from "../../../lib/sign-in-gate";

export const metadata = { title: "Connectors" };

export default async function ConnectorsPage({ searchParams }: { searchParams: Promise<{ provider?: string | string[] }> }) {
  const { provider } = await searchParams;
  const slug = typeof provider === "string" ? connectionProviderSlug(provider) : "";
  await requireSignedIn(slug ? providerConnectionPath(slug) : "/app/connectors");
  const providers = (await loadProviderSummaries()).filter((provider) => !provider.isDemo);
  const catalog = new Map<string, ConnectionProvider>();
  for (const provider of providers) {
    const slug = connectionProviderSlug(provider.slug);
    catalog.set(slug, { ...provider, slug, id: null, docsUrl: null });
  }
  for (const provider of [...discovery.providers, ...audit.providers]) {
    const slug = connectionProviderSlug(provider.slug);
    if (!catalog.has(slug)) {
      catalog.set(slug, { slug, name: provider.name, category: "Payment provider", description: "", id: null, docsUrl: null });
    }
  }
  const rows = buildConnectionCatalog([...catalog.values()])
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(({ slug, name, category, description }) => ({ slug, name, category, description }));
  return <ConnectorCatalog providers={rows}>{slug && <SelectedConnector slug={slug} />}</ConnectorCatalog>;
}
