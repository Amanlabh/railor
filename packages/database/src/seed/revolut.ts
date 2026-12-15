/**
 * Revolut — capability profile, so compare_providers, search_corridors and the
 * provider pages know the company Railor already prices (packages/core prices
 * Revolut's UK Standard-plan conversion rate; this file adds who it serves).
 *
 * Recorded from Revolut's own pages, read 2026-12-16:
 *
 *   help.revolut.com (UK) — "the company must be registered and able to prove
 *   its physical presence in the United Kingdom or the EEA"
 *   help.revolut.com (US) — "the company must be registered and you're able to
 *   submit a document to prove its physical presence in the United States"
 *   revolut.com/business — multi-currency accounts, transfers to 150+
 *   destinations, IBAN and SWIFT/BIC account details, accepting payments,
 *   physical and virtual team cards, forward contracts and interest on savings
 *   developer.revolut.com — Business API with a separate Sandbox app
 *
 * Only business coverage is claimed: these pages say nothing about personal
 * accounts, so individuals stay "unknown" rather than inferred.
 *
 * Insert-only and idempotent, in one transaction, is_demo: false.
 *
 *   pnpm --filter @railor/database revolut
 */
import "../dev-env.js";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { getDb, getDbHandle } from "../client.js";
import * as s from "../schema.js";

const hash = (v: string) => createHash("sha256").update(v).digest("hex");
const READ_AT = new Date("2026-12-16T00:00:00Z");

/** EU-27 plus Iceland, Liechtenstein and Norway. */
const EEA = ["AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "LI", "NO"];

const SOURCES = {
  ukEea: {
    url: "https://help.revolut.com/business/help/setting-up-an-account/is-my-business-eligible/what-country-of-residence-is-eligible-to-open-a-revolut-business-account/",
    title: "Eligible countries and territories for Revolut Business (Revolut United Kingdom)",
    type: "help_center" as const,
    excerpt:
      "To apply for a Revolut Business account, the company must be registered and able to prove its physical presence in the United Kingdom or the EEA.",
  },
  us: {
    url: "https://help.revolut.com/en-US/business/help/setting-up-an-account/is-my-business-eligible/what-country-of-residence-is-eligible-to-open-a-revolut-business-account/",
    title: "Eligible countries and territories for Revolut Business (Revolut United States)",
    type: "help_center" as const,
    excerpt:
      "To apply for a Revolut Business account, the company must be registered and you're able to submit a document to prove its physical presence in the United States.",
  },
  product: {
    url: "https://www.revolut.com/business/",
    title: "Business Account | Revolut Business",
    type: "official_docs" as const,
    excerpt:
      "Send transfers around the world with ease. Receive money with your IBAN and SWIFT/BIC account details. Accept payments online or in person. Exchange 25+ currencies at the interbank rate (within allowance, during market hours). Issue physical and virtual cards for you and your team.",
  },
  api: {
    url: "https://developer.revolut.com/docs/guides/manage-accounts/get-started/prepare-sandbox-environment",
    title: "Set up a test environment with Revolut Sandbox | Revolut Developer",
    type: "api" as const,
    excerpt: "The Revolut Business Sandbox is a separate app that mirrors the Production Revolut Business app, and you can use it to try the Business API.",
  },
};

const PRODUCTS = [
  { product: "wallet" as const, name: "Multi-currency business account", description: "Hold and exchange 25+ currencies, at the interbank rate within the plan's allowance during market hours." },
  { product: "payout" as const, name: "Business transfers", description: "Local and international transfers to 150+ destinations, including salaries, taxes and suppliers." },
  { product: "virtual_account" as const, name: "Account details", description: "Receive money with the account's IBAN and SWIFT/BIC details." },
  { product: "collection" as const, name: "Accept payments", description: "Accept payments online or in person, including Revolut Pay." },
  { product: "card_issuing" as const, name: "Team cards", description: "Issue physical and virtual cards for the account holder and their team, with spend controls." },
  { product: "treasury" as const, name: "Currency risk and savings", description: "Forward contracts, limit and stop orders, and interest on savings balances." },
];

export async function bootstrap(): Promise<string[]> {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const log: string[] = [];

    let [revolut] = await tx.select().from(s.providers).where(eq(s.providers.slug, "revolut")).limit(1);
    if (!revolut) {
      [revolut] = await tx
        .insert(s.providers)
        .values({
          slug: "revolut",
          name: "Revolut",
          isDemo: false,
          category: "Cross-border payments",
          description:
            "Business accounts for companies registered in the UK, the EEA or the US: multi-currency balances, transfers to 150+ destinations, account details, payment acceptance and team cards, with a Business API and sandbox.",
          websiteUrl: "https://www.revolut.com",
          docsUrl: "https://developer.revolut.com",
          headquartersCountry: "GB",
          hasApi: true,
          apiAccess: "public",
          hasSandbox: true,
          lastVerifiedAt: READ_AT,
        })
        .returning();
      log.push("created provider: revolut");
    } else {
      log.push("provider already exists: revolut");
    }
    const providerId = revolut!.id;

    const evidenceIds: Record<keyof typeof SOURCES, string> = {} as Record<keyof typeof SOURCES, string>;
    for (const [key, src] of Object.entries(SOURCES) as [keyof typeof SOURCES, (typeof SOURCES)[keyof typeof SOURCES]][]) {
      const rawHash = hash(src.url + src.excerpt);
      const [existing] = await tx
        .select({ id: s.evidence.id })
        .from(s.evidence)
        .where(and(eq(s.evidence.providerId, providerId), eq(s.evidence.rawHash, rawHash)))
        .limit(1);
      if (existing) {
        evidenceIds[key] = existing.id;
        log.push(`evidence already exists: ${key}`);
        continue;
      }
      const [row] = await tx
        .insert(s.evidence)
        .values({
          providerId,
          sourceUrl: src.url,
          sourceTitle: src.title,
          sourceType: src.type,
          retrievedAt: READ_AT,
          lastVerifiedAt: READ_AT,
          confidence: "0.9",
          rawExcerpt: src.excerpt,
          rawHash,
        })
        .returning({ id: s.evidence.id });
      evidenceIds[key] = row!.id;
      log.push(`created evidence: ${key}`);
    }

    for (const product of PRODUCTS) {
      const [existing] = await tx
        .select({ id: s.providerProducts.id })
        .from(s.providerProducts)
        .where(and(eq(s.providerProducts.providerId, providerId), eq(s.providerProducts.product, product.product)))
        .limit(1);
      if (existing) {
        log.push(`product already exists: ${product.product}`);
        continue;
      }
      await tx.insert(s.providerProducts).values({ providerId, ...product });
      log.push(`created product: ${product.product}`);
    }

    const wanted = ["GB", ...EEA, "US"];
    const known = new Set(
      (await tx.select({ code: s.countries.code }).from(s.countries).where(inArray(s.countries.code, wanted))).map((r) => r.code),
    );
    const missing = wanted.filter((code) => !known.has(code));
    if (missing.length) log.push(`skipped countries not in the countries table: ${missing.join(", ")}`);

    for (const country of wanted.filter((code) => known.has(code))) {
      const [existing] = await tx
        .select({ id: s.providerCapabilities.id })
        .from(s.providerCapabilities)
        .where(
          and(
            eq(s.providerCapabilities.providerId, providerId),
            eq(s.providerCapabilities.product, "payout"),
            eq(s.providerCapabilities.entityCountry, country),
            eq(s.providerCapabilities.customerType, "business"),
            isNull(s.providerCapabilities.destinationCountry),
          ),
        )
        .limit(1);
      if (existing) continue;
      const us = country === "US";
      await tx.insert(s.providerCapabilities).values({
        providerId,
        product: "payout",
        entityCountry: country,
        customerType: "business",
        availability: "supported",
        note: us
          ? "Revolut Business accepts companies registered in the United States that can document a physical presence there."
          : "Revolut Business accepts companies registered in the UK or the EEA that can prove a physical presence there.",
        derivation: "source",
        evidenceId: us ? evidenceIds.us : evidenceIds.ukEea,
        lastVerifiedAt: READ_AT,
      });
      log.push(`created capability: payout business ${country}`);
    }

    const [requirement] = await tx.select().from(s.requirements).where(eq(s.requirements.key, "business_address_proof")).limit(1);
    if (!requirement) throw new Error("requirement business_address_proof is missing");
    const [existingReq] = await tx
      .select({ id: s.providerRequirements.id })
      .from(s.providerRequirements)
      .where(and(eq(s.providerRequirements.providerId, providerId), eq(s.providerRequirements.requirementId, requirement.id)))
      .limit(1);
    if (!existingReq) {
      await tx.insert(s.providerRequirements).values({
        providerId,
        requirementId: requirement.id,
        customerType: "business",
        mandatory: true,
        note: "The company must be registered in the UK, the EEA or the US and prove its physical presence there, and the applicant must live in a country Revolut supports.",
        evidenceId: evidenceIds.ukEea,
        lastVerifiedAt: READ_AT,
      });
      log.push("created requirement: business_address_proof");
    } else {
      log.push("requirement already exists: business_address_proof");
    }
    return log;
  });
}

async function main() {
  const { close } = await getDbHandle();
  for (const line of await bootstrap()) console.log(line);
  await close();
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
