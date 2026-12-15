import { describe, expect, it } from "vitest";
import type { CustomerContext } from "../customer-profiles.js";
import { confirmedScheduleDate, FIRST_READ_WINDOW_DAYS, type FeePageCheck } from "../fee-watch/schedule-date.js";
import { comparePrices, PUBLISHED_PRICING } from "../pricing.js";

const day = (iso: string) => new Date(`${iso}T05:00:00Z`);
const clean = (overrides: Partial<FeePageCheck> = {}): FeePageCheck => ({
  lastCheckedAt: day("2026-12-16"), failureCount: 0, firstReadAt: day("2026-12-10"), lastChangeAt: null, ...overrides,
});

describe("a published fee's date", () => {
  it("moves to the last clean re-read of the page", () => {
    expect(confirmedScheduleDate("2026-12-04", clean())).toEqual(day("2026-12-16"));
  });

  it("stays on the typed-in day without a watch, or when the last read failed", () => {
    expect(confirmedScheduleDate("2026-12-04", undefined)).toBeNull();
    expect(confirmedScheduleDate("2026-12-04", clean({ lastCheckedAt: null }))).toBeNull();
    expect(confirmedScheduleDate("2026-12-04", clean({ failureCount: 1 }))).toBeNull();
    expect(confirmedScheduleDate("2026-12-04", clean({ firstReadAt: null }))).toBeNull();
  });

  it("stays when the watch first read the page too long after the fee was typed in", () => {
    const tooLate = new Date(Date.parse("2026-12-04T00:00:00Z") + (FIRST_READ_WINDOW_DAYS + 1) * 86_400_000);
    expect(confirmedScheduleDate("2026-12-04", clean({ firstReadAt: tooLate, lastCheckedAt: new Date(tooLate.getTime() + 86_400_000) }))).toBeNull();
  });

  it("stays while a change found after the fee was typed in is waiting or confirmed", () => {
    expect(confirmedScheduleDate("2026-12-04", clean({ lastChangeAt: day("2026-12-12") }))).toBeNull();
  });

  it("moves again once the fee is retyped after the change was found", () => {
    // The person saw the 12 Dec change and typed in the new fee on 13 Dec.
    expect(confirmedScheduleDate("2026-12-13", clean({ lastChangeAt: day("2026-12-12") }))).toEqual(day("2026-12-16"));
  });

  it("never moves backwards or to the same day", () => {
    expect(confirmedScheduleDate("2026-12-16", clean())).toBeNull();
    expect(confirmedScheduleDate("2026-12-20", clean())).toBeNull();
  });
});

describe("published prices with the fee watch", () => {
  const context: CustomerContext = { profile: "business", country: "IN", direction: "receive", purpose: "services" };
  const input = { sourceCurrency: "USD", destinationCurrency: "INR", amount: 1000, context };
  const fetcher: typeof fetch = async () => new Response("{}", { status: 503 });
  const dashx = PUBLISHED_PRICING.find((schedule) => schedule.slug === "dashx")!;

  it("dates DashX by the watch's clean re-read and says so", async () => {
    const checks = new Map([[`dashx ${dashx.sourceUrl}`, clean({ firstReadAt: new Date(`${dashx.observedAt}T09:00:00Z`), lastCheckedAt: day("2026-12-16") })]]);
    const result = await comparePrices(input, { fetcher, feePageChecks: async () => checks, now: day("2026-12-16") });
    const row = result.rows.find((r) => r.providerSlug === "dashx" && r.basis === "published");
    expect(row?.observedAt).toBe(day("2026-12-16").toISOString());
    expect(row?.notes.join(" ")).toContain("re-read the page on 2026-12-16");
  });

  it("keeps the typed-in day when the watch can't be read", async () => {
    const result = await comparePrices(input, { fetcher, feePageChecks: async () => { throw new Error("db down"); } });
    const row = result.rows.find((r) => r.providerSlug === "dashx" && r.basis === "published");
    expect(row?.observedAt).toBe(new Date(`${dashx.observedAt}T00:00:00Z`).toISOString());
  });
});
