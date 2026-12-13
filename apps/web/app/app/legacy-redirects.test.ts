import { expect, it, vi } from "vitest";
import RoutingPage from "./routing/page";
import ConnectionsPage from "./settings/connections/page";

vi.mock("next/navigation", () => ({
  redirect: (path: string) => { throw new Error(path); },
}));

it("opens provider comparison for the retired routing workspace", () => {
  expect(() => RoutingPage()).toThrow(/^\/app\/compare$/);
});

it.each([
  [undefined, "/app/connectors"],
  ["market:Wise", "/app/connectors?provider=wise"],
  [["wise", "bridge"], "/app/connectors"],
] as const)("redirects legacy connection selection %j", async (provider, destination) => {
  const value = typeof provider === "object" ? [...provider] : provider;
  await expect(ConnectionsPage({ searchParams: Promise.resolve({ provider: value }) }))
    .rejects.toEqual(new Error(destination));
});
