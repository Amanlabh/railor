import { redirect } from "next/navigation";
import { providerConnectionPath } from "../../../../lib/connection-navigation";

export default async function ConnectionsPage({ searchParams }: { searchParams: Promise<{ provider?: string | string[] }> }) {
  const { provider } = await searchParams;
  redirect(typeof provider === "string" && provider ? providerConnectionPath(provider) : "/app/connectors");
}
