import { ApiError, snake, type PublicApiContext } from "../../../lib/api-auth";
import { runPriceCheck } from "../../../lib/pricing";
import { PriceBody } from "../../../lib/provider-price";
import { ageSeconds, providerLink, summarizePrices } from "../../../lib/price-summary";
import { siteOrigin } from "../../../lib/seo";
import { camelTop, jsonBody, v1Route } from "../../../lib/v1";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

/**
 * POST /v1/prices — { source_currency, destination_currency, amount, destination_country?, include_market?, context? }.
 * GET /v1/prices?from=USD&to=INR&amount=1000[&country=IN&profile=personal&sender_country=US] — the same, for agents and browsers.
 *
 * Free, with or without a key (a key raises the speed limits). Every row says where its number came
 * from (`basis`: exact | live_public | published | market_estimate); rows are ranked by recipient_amount,
 * incomplete-cost rows after complete ones. `summary` names the best complete everyday price in one sentence,
 * and `link` on each row is the provider's page for this transfer.
 */
export const POST = v1Route("/v1/prices", "POST", async (context, request) => {
  return priceCheck(context, PriceBody.parse(camelTop(await jsonBody(request))));
}, { anonymous: true });

export const GET = v1Route("/v1/prices", "GET", async (context, request) => {
  const query = new URL(request.url).searchParams;
  const pick = (...names: string[]) => names.map((name) => query.get(name)).find((value) => value !== null && value !== "") ?? undefined;
  const profile = pick("profile");
  const senderCountry = pick("sender_country", "country_of_sender");
  const direction = pick("direction") ?? "send";
  return priceCheck(context, PriceBody.parse({
    sourceCurrency: pick("from", "source_currency"),
    destinationCurrency: pick("to", "destination_currency"),
    amount: pick("amount"),
    destinationCountry: pick("country", "destination_country"),
    ...(pick("include_market") ? { includeMarket: pick("include_market") === "true" } : {}),
    ...(profile ? { context: {
      profile,
      country: (senderCountry ?? "").toUpperCase(),
      direction,
      purpose: pick("purpose") ?? (profile === "personal" ? "personal" : "services"),
    } } : {}),
  }));
}, { anonymous: true });

type PriceInput = ReturnType<typeof PriceBody.parse>;

async function priceCheck(context: PublicApiContext, input: PriceInput) {
  if (input.sourceCurrency.toUpperCase() === input.destinationCurrency.toUpperCase()) throw new ApiError(400, "invalid_request", "Pick two different currencies.");
  // Google-grounded verification of each row is paid work: Business and Enterprise only.
  const result = await runPriceCheck(context.organizationId, input, { paidWork: context.verifiedChecks });
  const origin = siteOrigin();
  const transfer = { from: result.input.sourceCurrency, to: result.input.destinationCurrency, amount: result.input.amount };
  const page = new URLSearchParams({ from: transfer.from, to: transfer.to, amount: String(transfer.amount) });
  const now = Date.now();
  return {
    body: {
      object: "price_check",
      source_currency: result.input.sourceCurrency,
      destination_currency: result.input.destinationCurrency,
      amount: result.input.amount,
      destination_country: result.input.destinationCountry ?? null,
      context: result.input.context ?? null,
      comparison_scope: input.context ? "profile_specific" : "unscoped_reference",
      warnings: input.context ? [] : ["No customer context supplied. Prices are unscoped references; supply context.profile, country, direction and purpose to compare eligible products."],
      summary: summarizePrices(result.rows, result.input, origin),
      reference: result.reference ? { rate: result.reference.rate, source: result.reference.source, observed_at: result.reference.observedAt } : null,
      data: result.rows.map((r) => ({
        provider: r.providerSlug,
        provider_name: r.providerName,
        basis: r.basis,
        recipient_amount: r.recipientAmount,
        fee_amount: r.feeAmount,
        fee_currency: r.feeCurrency,
        rate: r.rate,
        rate_source: r.rateSource ? snake(r.rateSource) : null,
        total_cost_pct: r.totalCostPct,
        cost_complete: !r.partial,
        comparable: Boolean(input.context && !r.partial && r.profileAssessment?.status === "documented" && r.basis !== "market_estimate" && !r.publicOffer),
        shortfall_vs_best: input.context ? r.shortfall ?? null : null,
        profile_assessment: r.profileAssessment ? snake({ ...r.profileAssessment }) : null,
        public_comparison: r.publicComparison ? snake(r.publicComparison) : null,
        public_offer: r.publicOffer ? snake(r.publicOffer) : null,
        side: r.side ?? null,
        delivery: r.delivery,
        observed_at: r.observedAt,
        age_seconds: ageSeconds(r.observedAt, now),
        expires_at: r.expiresAt ?? null,
        source: r.source,
        link: providerLink(origin, r.providerSlug, transfer),
        notes: r.notes,
      })),
      unavailable: result.unavailable.map((u) => ({ provider: u.providerSlug, provider_name: u.providerName, reason: u.reason, connectable: Boolean(u.connectable) })),
      verified_checks: context.verifiedChecks,
      attribution: { text: "Prices by Railor", url: `${origin}/app/prices?${page}` },
      generated_at: result.generatedAt,
    },
  };
}
