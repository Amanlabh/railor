import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { PlanCards } from "./plan-cards";

vi.mock("../../lib/billing/config", () => ({ availableMethods: () => ({ card: true }) }));
vi.mock("../../lib/wallet", () => ({ WALLET_USAGE_PRICE_CENTS: { whatsapp_alert: 1, daily_update: 1 } }));
vi.mock("../../lib/messaging", () => ({ channelConfigured: () => false }));

it.each([["free", "100"], ["plus", "600"], ["business", "10,000"]] as const)(
  "places metered pricing before enterprise and shows the %s allowance",
  (current, allowance) => {
    const html = renderToStaticMarkup(<PlanCards current={current} forSale={["plus","business"]} action={id => <a href={"/" + id}>{id}</a>} />);
    expect(html.match(/data-plan="[^"]+"/g)).toEqual(["free","plus","business","usage"].map(id => 'data-plan="' + id + '"'));
    expect(html).toContain("$0.005");
    expect(html).toContain("After your " + allowance + " included monthly requests");
    expect(html).toContain('href="/developer"');
    expect(html).toContain('href="/enterprise"');
    expect(html.indexOf("Custom Enterprise")).toBeGreaterThan(html.indexOf("Pay per use"));
    expect(html.match(/Current plan/g)).toHaveLength(1);
  }
);
