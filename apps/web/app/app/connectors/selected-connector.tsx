import Link from "next/link";
import { redirect } from "next/navigation";
import { getPlatformPaymentFlags } from "@railor/core";
import { getSession } from "../../../lib/auth";
import { getConnectionDirectory } from "../../../lib/connections";
import { getEntitlement } from "../../../lib/entitlements";
import { appOrigin } from "../../../lib/security";
import { ConnectionCard, type ConnectionCardProps } from "../../../components/app/connection-card";

export async function SelectedConnector({ slug }: { slug: string }) {
  const session = await getSession();
  if (!session?.organization) redirect("/login");
  const org = session.organization;

  const [rows, flags, entitlement] = await Promise.all([getConnectionDirectory(org.id), getPlatformPaymentFlags(), getEntitlement(org.id)]);
  const canManage = session.role === "owner" || session.role === "admin";
  // A webhook URL needs the deployment's public origin. If it is misconfigured the page must still work; the
  // URL is simply unavailable (the readiness check reports the misconfiguration).
  let origin: string | null = null;
  try {
    origin = appOrigin();
  } catch {
    origin = null;
  }

  const row = rows.find(item => item.provider.slug === slug);
  if (!row) return <p>This connector is unavailable. <Link href="/app/connectors">Back to connectors</Link></p>;
  const { provider, adapter, payout, connections, requested } = row;
  const card: ConnectionCardProps = {
    providerId: provider.id,
    slug: provider.slug,
    name: provider.name,
    category: provider.category,
    description: provider.description,
    docsUrl: provider.docsUrl,
    pricingSourceUrl: provider.pricingSourceUrl,
    requested,
    defaultEmail: session.user.email,
    canManage: canManage && entitlement.limits.providerConnections,
    hasAdapter: Boolean(adapter),
    canQuote: Boolean(adapter?.getQuote),
    payout: payout ? { verification: payout.verification, methods: payout.supportedMethods } : null,
    liveApproved: flags.liveProviders.includes(provider.slug),
    credentialFields: [...(adapter?.credentialFields ?? []), ...(payout?.payoutCredentialFields ?? [])],
    connections: connections.map((c) => ({
      id: c.id,
      environment: c.environment,
      status: c.status,
      lastCheckedAt: c.lastCheckedAt?.toISOString() ?? null,
      lastCheckDetail: c.lastCheckDetail,
      webhookUrl: origin && payout?.verifyWebhook ? `${origin}/api/webhooks/providers/${provider.slug}/${c.id}` : null,
    })),
  };

  return (
    <section className="mb-5 space-y-3 scroll-mt-24" id="account" aria-label="Provider account">
      <div className="flex items-center justify-between text-sm">
        <h2 className="font-semibold">Provider account</h2>
        <Link href="/app/connectors" className="underline">Close</Link>
      </div>
      {card.hasAdapter && !entitlement.limits.providerConnections && (
        <p className="text-sm">Provider connections require a Personal plan or higher. <Link className="underline" href="/app/upgrade">See plans</Link></p>
      )}
      <ConnectionCard key={slug} {...card} initialOpen={card.canManage && !connections.length} />
    </section>
  );
}
