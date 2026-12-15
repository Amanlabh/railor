/**
 * The Postgres pool must survive a dropped idle connection. Run: pnpm --filter @railor/database test
 */
import { describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import pg from "pg";
import { keepPoolAlive } from "./client.js";

describe("keepPoolAlive", () => {
  it("turns an idle-connection error into a warning instead of an uncaught exception", async () => {
    const warn = mock.method(console, "warn", () => {});
    const bare = new pg.Pool({ connectionString: "postgres://railor@127.0.0.1:1/railor" });
    const kept = new pg.Pool({ connectionString: "postgres://railor@127.0.0.1:1/railor" });
    try {
      // Without a listener Node throws the error, which is what crashed production.
      assert.throws(() => bare.emit("error", new Error("Connection terminated unexpectedly")), /Connection terminated/);
      keepPoolAlive(kept);
      assert.doesNotThrow(() => kept.emit("error", new Error("Connection terminated unexpectedly")));
      assert.equal(warn.mock.callCount(), 1);
      assert.match(String(warn.mock.calls[0]!.arguments[0]), /Connection terminated unexpectedly/);
    } finally {
      warn.mock.restore();
      await Promise.all([bare.end(), kept.end()]);
    }
  });
});
