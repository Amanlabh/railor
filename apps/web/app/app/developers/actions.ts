"use server";

import { revalidatePath } from "next/cache";
import { and, eq, isNull } from "drizzle-orm";
import { newLiveSecret } from "../../../lib/live-key";
import { apiKeys, getDb } from "@railor/database";
import { requireSession, hashApiKey } from "../../../lib/auth";
import { createAgentLiveKey } from "../../../lib/org";

export async function prepareAgentKey() {
  const session = await requireSession();
  if (!session.organization || (session.role !== "owner" && session.role !== "admin")) {
    return { ok: false as const };
  }
  const key = await createAgentLiveKey(session.organization.id, session.user.id);
  if (!key.created) return { ok: false as const, error: "already_exists" as const };
  revalidatePath("/app/developers");
  return { ok: true as const, ...key };
}

export async function revokeKey(id: string) {
  const session = await requireSession();
  if (!session.organization) return { ok: false as const };
  if (session.role !== "owner" && session.role !== "admin") return { ok: false as const, error: "insufficient_role" };
  const db = await getDb();
  const [key] = await db.select().from(apiKeys).where(eq(apiKeys.id, id)).limit(1);
  if (!key || key.organizationId !== session.organization.id) return { ok: false as const };
  await db.update(apiKeys).set({ revokedAt: new Date() }).where(eq(apiKeys.id, id));
  revalidatePath("/app/developers");
  return { ok: true as const };
}

/** Replace only the selected key, keeping its mode and cap. Other integrations retain their keys. */
export async function regenerateKey(id: string) {
  const session = await requireSession();
  if (!session.organization || !["owner", "admin"].includes(session.role ?? "")) return { ok: false as const, error: "insufficient_role" };
  const db = await getDb(); const organizationId = session.organization.id;
  const result = await db.transaction(async tx => {
    const [old] = await tx.select().from(apiKeys).where(and(eq(apiKeys.id, id), eq(apiKeys.organizationId, organizationId), isNull(apiKeys.revokedAt))).for("update").limit(1);
    if (!old || old.mode !== "live") return { ok: false as const, error: "key_unavailable" };
    const secret = newLiveSecret();
    const [key] = await tx.insert(apiKeys).values({
      organizationId, createdBy: session.user.id, label: "Railor", mode: "live",
      prefix: secret.slice(0, 12), keyHash: hashApiKey(secret), revealableSecret: null,
      monthlyRequestCap: old.monthlyRequestCap,
    }).returning();
    await tx.update(apiKeys).set({ revokedAt: new Date() }).where(eq(apiKeys.id, old.id));
    return { ok: true as const, secret, id: key!.id, mode: old.mode };
  });
  revalidatePath("/app/developers"); return result;
}
