import { API_TIERS, PLAN_PRICES } from "./plans";
import { COUNTRY_PAGE_COUNT } from "./coverage-counts";

export const PRICING_SUMMARY = `Compare payouts across ${COUNTRY_PAGE_COUNT} countries for free. Personal costs $${PLAN_PRICES.plus.monthlyUsd} a month and Business $${PLAN_PRICES.business.monthlyUsd}. API calls are free within request limits.`;

export const PRICING_ANSWERS = [
  { q: "Can I check a transfer without a subscription?", a: "Yes. Compare exchange rates, fees and estimated bank credits without signing in. The provider you choose sets the final transfer price." },
  { q: "How much do the paid plans cost?", a: `The monthly list prices in US dollars are $${PLAN_PRICES.plus.monthlyUsd} for Personal and $${PLAN_PRICES.business.monthlyUsd} for Business. Check the plan cards for availability. Some optional tools use separate wallet credits.` },
  { q: "What does an API comparison cost?", a: `Railor charges no per-request fee. An ordinary client without a key can make ${API_TIERS.anonymous.perDay} requests per day. A free key allows ${API_TIERS.free.perDay.toLocaleString("en-US")} and a Business key allows ${API_TIERS.business.perDay.toLocaleString("en-US")}. Per-minute limits also apply.` },
  { q: "Does a Railor plan cover checkout processing?", a: "No. Railor compares providers. Railor Pay is a separate service for merchants who want to accept stablecoin payments." },
] as const;
