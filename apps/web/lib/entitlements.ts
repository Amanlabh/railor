import "server-only";
import { cache } from "react";
import { eq, sql } from "drizzle-orm";
import { monthStart } from "@railor/core";
import { getDb, organizationEntitlements, organizations, rateLimitBuckets, type RailorDb } from "@railor/database";
import { API_TIERS, apiTierFor, effectivePlan, PLAN_LIMITS } from "./plans";
import { limitKey } from "./rate-limit";

export async function getEntitlement(organizationId: string, db?: RailorDb) {
  const connection = db ?? await getDb();
  const [row] = await connection.select().from(organizationEntitlements).where(eq(organizationEntitlements.organizationId, organizationId)).limit(1);
  const plan = effectivePlan(row);
  return { plan, limits: PLAN_LIMITS[plan], validUntil: row?.validUntil ?? null, status: row?.status === "revoked" ? "revoked" : row && row.plan !== "free" && plan === "free" ? "expired" : "active" };
}

/** This month's requests, today's requests against the daily limit, and the workspace's API tier. */
export const getWorkspaceApiUsage = cache(async (organizationId: string) => {
  const db = await getDb();
  const since = monthStart();
  const day = Math.floor(Date.now() / DAY_MS) * DAY_MS;
  const [entitlement, rows] = await Promise.all([
    getEntitlement(organizationId, db),
    db.select({ key: rateLimitBuckets.key, windowStart: rateLimitBuckets.windowStart, count: rateLimitBuckets.count }).from(rateLimitBuckets)
      .where(sql`(${rateLimitBuckets.key} = ${`api-month:${organizationId}`} and ${rateLimitBuckets.windowStart} = ${since})
        or (${rateLimitBuckets.key} = ${limitKey("api-day", `org:${organizationId}`)} and ${rateLimitBuckets.windowStart} = ${new Date(day)})`),
  ]);
  const tier = apiTierFor(entitlement.plan);
  const count = (prefix: string) => rows.find((row) => row.key.startsWith(prefix))?.count ?? 0;
  return { entitlement, used: count("api-month:"), today: count("api-day:"), since, tier, limits: API_TIERS[tier] };
});

const DAY_MS = 86_400_000;

/** Serializes quota checks and resource creation against the organization's stable row. */
export async function withOrgLock<T>(organizationId: string, action: (db: RailorDb, entitlement: Awaited<ReturnType<typeof getEntitlement>>) => Promise<T>): Promise<T> {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const [org] = await tx.select({ id: organizations.id }).from(organizations).where(eq(organizations.id, organizationId)).for("update");
    if (!org) throw new Error("Organization not found");
    return action(tx, await getEntitlement(organizationId, tx));
  });
}

const nextMonth = (now: Date) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

function addToCounter(db: RailorDb, key: string, windowStart: Date, expiresAt: Date, by = 1) {
  return db.insert(rateLimitBuckets).values({ key, windowStart, expiresAt, count: by })
    .onConflictDoUpdate({ target: [rateLimitBuckets.key, rateLimitBuckets.windowStart], set: { count: sql`${rateLimitBuckets.count} + ${by}` } });
}

/**
 * Counts one API request for the month: the workspace's usage figure, and the key's own
 * monthly cap when an owner set one. Speed limits are enforced before this (api-auth).
 * Returns false, counting nothing, when the key has reached its own cap.
 */
export async function countApiRequest(organizationId: string, keyId: string, keyCap: number | null): Promise<boolean> {
  const db = await getDb();
  const now = new Date();
  const month = monthStart(now);
  const perKey = `api-month-key:${keyId}`;
  if (keyCap !== null) {
    // Atomic: the row only grows while it is under the cap, so concurrent requests cannot overrun it.
    const [row] = await db.insert(rateLimitBuckets).values({ key: perKey, windowStart: month, expiresAt: nextMonth(now), count: 1 })
      .onConflictDoUpdate({
        target: [rateLimitBuckets.key, rateLimitBuckets.windowStart],
        set: { count: sql`${rateLimitBuckets.count} + 1` },
        setWhere: sql`${rateLimitBuckets.count} < ${keyCap}`,
      }).returning({ count: rateLimitBuckets.count });
    if (!row || row.count > keyCap) return false;
  } else {
    await addToCounter(db, perKey, month, nextMonth(now));
  }
  await addToCounter(db, `api-month:${organizationId}`, month, nextMonth(now));
  return true;
}
