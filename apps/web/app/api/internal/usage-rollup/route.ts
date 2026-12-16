import { NextResponse } from "next/server";
import { pruneApiUsage, rollupApiUsageDay } from "@railor/core";
import { ensureMigrated, getDb, rateLimitBuckets } from "@railor/database";
import { lt } from "drizzle-orm";
import { cronGuard } from "../../../../lib/cron";
import { pruneVisits } from "../../../../lib/visits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Daily usage rollup + retention job, meant to be called by an external
 * scheduler (Cloud Scheduler in production). Rolls up
 * yesterday's api_usage into api_usage_daily, then prunes raw rows older
 * than 14 days, analytics visits older than 180 days, and rate-limit
 * counters a day after their window closed (the privacy policy promises all three).
 *
 * Requires CRON_SECRET to be set; without it the route refuses to run
 * rather than being an open unauthenticated write endpoint.
 */
export async function POST(request: Request) {
  // Constant-time Bearer CRON_SECRET check shared by every scheduler hook.
  const denied = cronGuard(request);
  if (denied) return denied;

  await ensureMigrated();
  const yesterday = new Date(Date.now() - 86_400_000);
  const rollup = await rollupApiUsageDay(yesterday);
  const pruned = await pruneApiUsage(14);

  const visitsPruned = await pruneVisits();
  const db = await getDb();
  const rateLimitsPruned = (
    await db.delete(rateLimitBuckets).where(lt(rateLimitBuckets.expiresAt, new Date(Date.now() - 86_400_000))).returning({ key: rateLimitBuckets.key })
  ).length;

  return NextResponse.json({ ok: true, rollup, pruned, visitsPruned, rateLimitsPruned });
}

// Cloud Scheduler calls this with GET and the same bearer secret (see deploy/web/crons.json),
// so GET needs to do exactly what POST does, not a separate route.
export { POST as GET };
