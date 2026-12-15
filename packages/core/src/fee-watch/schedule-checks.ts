import { eq, sql } from "drizzle-orm";
import { getDb, providers, sourceDocuments } from "@railor/database";
import { FEE_WATCH_PARSER } from "./watch.js";
import type { FeePageCheck } from "./schedule-date.js";

let cached: { at: number; checks: Map<string, FeePageCheck> } | null = null;
const CACHE_MS = 10 * 60_000;

/**
 * The fee watch's state for each provider's page, keyed `${slug} ${url}`. Read at most every ten
 * minutes per process: the watch runs once a day. Empty when the database can't be read, so a
 * price check never fails over it.
 */
export async function feePageChecks(): Promise<Map<string, FeePageCheck>> {
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.checks;
  try {
    const db = await getDb();
    const rows = await db.select({
      slug: providers.slug,
      url: sourceDocuments.url,
      lastCheckedAt: sourceDocuments.lastCheckedAt,
      failureCount: sourceDocuments.failureCount,
      firstReadAt: sql<string | null>`(select min(s.fetched_at) from source_snapshots s where s.source_document_id = ${sourceDocuments.id} and s.raw_payload->>'kind' = 'fee_watch')`,
      lastChangeAt: sql<string | null>`(select max(s.fetched_at) from source_snapshots s where s.source_document_id = ${sourceDocuments.id} and s.raw_payload->>'kind' = 'fee_watch' and s.raw_payload->>'review' in ('pending', 'real'))`,
    }).from(sourceDocuments)
      .innerJoin(providers, eq(sourceDocuments.providerId, providers.id))
      .where(eq(sourceDocuments.parser, FEE_WATCH_PARSER));
    const date = (value: Date | string | null) => (value === null ? null : new Date(value));
    const checks = new Map(rows.map((row) => [`${row.slug} ${row.url}`, {
      lastCheckedAt: date(row.lastCheckedAt),
      failureCount: row.failureCount ?? 0,
      firstReadAt: date(row.firstReadAt),
      lastChangeAt: date(row.lastChangeAt),
    }]));
    cached = { at: Date.now(), checks };
    return checks;
  } catch {
    return new Map();
  }
}

export function resetFeePageChecks() {
  cached = null;
}
