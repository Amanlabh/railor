import { loadProviderSummaries } from "@railor/core";
import { authenticate, recordUsage, normalizeApiError, snake, type PublicApiContext } from "../../../lib/api-auth";
import { apiJson } from "../../../lib/v1";
import { hideDemoProvider } from "../../../lib/demo-providers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /v1/providers — cursor-free list of mapped providers with freshness. */
export async function GET(request: Request) {
  const started = Date.now();
  let context: PublicApiContext | null = null;
  try {
    context = await authenticate(request, { anonymous: true });
    const url = new URL(request.url);
    const product = url.searchParams.get("product");
    const country = url.searchParams.get("country");

    let providers = (await loadProviderSummaries()).filter((p) => !hideDemoProvider(p.isDemo));
    if (product) providers = providers.filter((p) => p.products.includes(product));
    if (country)
      providers = providers.filter((p) => p.headquartersCountry === country.toUpperCase());

    await recordUsage(context, "/v1/providers", "GET", 200, Date.now() - started);
    return apiJson(context, {
      object: "list",
      request_id: context.requestId,
      data: providers.map((p) => ({
        object: "provider",
        ...snake({
          id: p.id,
          slug: p.slug,
          name: p.name,
          category: p.category,
          isDemo: p.isDemo,
          products: p.products,
          assets: p.assets,
          networks: p.networks,
          countryCount: p.countryCount,
          currencyCount: p.currencyCount,
          customerTypes: p.customerTypes,
          hasApi: p.hasApi,
          hasSandbox: p.hasSandbox,
          hasWebhooks: p.hasWebhooks,
          lastVerifiedAt: p.lastVerifiedAt,
        }),
      })),
      has_more: false,
    });
  } catch (error) {
    const { status, code, message } = normalizeApiError(error, context?.requestId);
    await recordUsage(context, "/v1/providers", "GET", status, Date.now() - started);
    return apiJson(context, 
      { object: "error", request_id: context?.requestId, error: { code, message } },
      { status }, error);
  }
}
