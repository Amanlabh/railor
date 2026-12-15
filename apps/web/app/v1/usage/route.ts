import { API_TIERS } from "../../../lib/plans";
import { v1Route } from "../../../lib/v1";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /v1/usage — the caller's API tier, its limits and what is left. Works with or without a key,
 * so an agent can check before a burst of calls. This request counts like any other.
 */
export const GET = v1Route("/v1/usage", "GET", async (context) => {
  const { allowance } = context;
  return {
    body: {
      object: "usage",
      tier: allowance.tier,
      tier_name: API_TIERS[allowance.tier].name,
      per_minute: allowance.perMinute,
      per_day: allowance.perDay,
      remaining_minute: allowance.remainingMinute,
      remaining_day: allowance.remainingDay,
      minute_resets_at: new Date(allowance.resetMinute).toISOString(),
      day_resets_at: new Date(allowance.resetDay).toISOString(),
      verified_checks: context.verifiedChecks,
    },
  };
}, { anonymous: true });
