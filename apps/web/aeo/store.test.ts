import { expect, test, vi } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { today } from "./metrics";

const state = vi.hoisted(() => ({ admin: false, db: null as unknown }));
vi.mock("server-only", () => ({}));
vi.mock("@railor/database", () => ({ getDb: async () => state.db }));
vi.mock("../lib/operator-page", () => ({ isOperatorRequest: async () => state.admin }));

test("private report, authenticated ingestion, manual reviews, signup attribution and deduplication", async () => {
  const pg = new PGlite();
  try {
    state.db = drizzle(pg);
    const admin = await import("../app/api/admin/aeo/route");
    const ingest = await import("../app/api/internal/aeo/route");
    const store = await import("./store");
    expect((await admin.GET()).status).toBe(403);
    vi.stubEnv("AEO_INGEST_SECRET", "a".repeat(32));
    const sample = {
      engine: "Gemini",
      question: 1,
      day: today(),
      urls: [],
      text: "Example",
      model: "test",
      review: "auto",
    };
    const send = (body: unknown, token = "a".repeat(32)) =>
      new Request("https://example.org", {
        method: "POST",
        headers: { authorization: "Bearer " + token },
        body: JSON.stringify(body),
      });
    expect((await admin.POST(send(sample))).status).toBe(403);
    expect((await ingest.POST(send(sample, "wrong"))).status).toBe(401);
    expect((await ingest.POST(send({ ...sample, review: "recommended" }))).status).toBe(400);
    expect((await ingest.POST(send(sample))).status).toBe(204);
    state.admin = true;
    expect((await admin.POST(send({ ...sample, review: "absent" }))).status).toBe(204);
    await ingest.POST(send(sample));
    await store.startExperiment();
    await store.attribute("local", "Browser", "Claude");
    await store.attribute("local", "Browser", "Gemini");
    await store.attribute("local", "Browser", null, true);
    const report = await (await admin.GET()).json();
    expect(report.samples).toHaveLength(1);
    expect(report.samples[0].review).toBe("absent");
    expect(report.start).toBe(today());
    expect(report.referrals).toEqual([{ engine: "Claude", visits: 1, signups: 1, day: today() }]);
  } finally {
    vi.unstubAllEnvs();
    await pg.close();
  }
}, 30000);
