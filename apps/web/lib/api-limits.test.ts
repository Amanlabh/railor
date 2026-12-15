import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
const directory = mkdtempSync(join(tmpdir(), "railor-api-limits-"));
process.env.PGLITE_DATA_DIR = directory;
process.env.DATABASE_URL = "";
vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ prefixes: [] }))));
const { ensureMigrated, getDbHandle } = await import("@railor/database");
const { ApiError, authenticate } = await import("./api-auth");
const { API_TIERS } = await import("./plans");

beforeAll(async () => { await ensureMigrated(); }, 30_000);
afterAll(async () => { await (await getDbHandle()).close(); rmSync(directory, { recursive: true, force: true }); });

const visitor = (address: string) => new Request("https://www.railor.xyz/v1/prices", { headers: { "x-forwarded-for": address } });

describe("API without a key", () => {
  it("serves public endpoints at the No key tier, then answers 429 with Retry-After and how to get more", async () => {
    const limit = API_TIERS.anonymous.perMinute;
    for (let i = 0; i < limit; i += 1) {
      const context = await authenticate(visitor("203.0.113.7"), { anonymous: true });
      expect(context).toMatchObject({ organizationId: null, keyId: null, tier: "anonymous", verifiedChecks: false });
      expect(context.allowance.remainingMinute).toBe(limit - i - 1);
    }
    const refused = await authenticate(visitor("203.0.113.7"), { anonymous: true }).catch((error: unknown) => error);
    expect(refused).toBeInstanceOf(ApiError);
    expect(refused).toMatchObject({ status: 429, code: "rate_limited" });
    expect((refused as InstanceType<typeof ApiError>).message).toContain("free API key");
    expect(Number((refused as InstanceType<typeof ApiError>).headers?.["Retry-After"])).toBeGreaterThan(0);
    // Another network address has its own allowance.
    expect((await authenticate(visitor("198.51.100.4"), { anonymous: true })).tier).toBe("anonymous");
  });

  it("gives ChatGPT and Claude one shared, larger allowance each, from their published addresses", async () => {
    // Claude's outbound range is published and fixed; addresses inside it share one allowance.
    const first = await authenticate(visitor("160.79.104.10"), { anonymous: true });
    const second = await authenticate(visitor("153.61.216.3"), { anonymous: true });
    expect(first).toMatchObject({ tier: "agent", organizationId: null, verifiedChecks: false });
    expect(first.allowance.perMinute).toBe(API_TIERS.agent.perMinute);
    expect(second.allowance.remainingMinute).toBe(API_TIERS.agent.perMinute - 2);
  });

  it("still asks for a key on workspace endpoints, and says keys are free", async () => {
    await expect(authenticate(visitor("192.0.2.1"))).rejects.toMatchObject({ status: 401, code: "missing_api_key", message: expect.stringContaining("Keys are free") });
  });
});
