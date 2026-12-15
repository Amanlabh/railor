import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { PlanCards } from "./plan-cards";

vi.mock("../../lib/billing/config", () => ({ availableMethods: () => ({ card: true }) }));
vi.mock("../../lib/wallet", () => ({ WALLET_USAGE_PRICE_CENTS: { whatsapp_alert: 1, daily_update: 1 } }));
vi.mock("../../lib/messaging", () => ({ channelConfigured: () => false }));

it.each([["free", "20 / min, 1,000 / day"], ["plus", "20 / min, 1,000 / day"], ["business", "600 / min, 50,000 / day"]] as const)(
  "places the free API before enterprise and shows the %s plan's API speed",
  (current, allowance) => {
    const html = renderToStaticMarkup(<PlanCards current={current} forSale={["plus","business"]} action={id => <a href={"/" + id}>{id}</a>} />);
    expect(html.match(/data-plan="[^"]+"/g)).toEqual(["free","plus","business","usage"].map(id => 'data-plan="' + id + '"'));
    expect(html).not.toContain("$0.005");
    expect(html).toContain("Free API");
    expect(html).toContain("API: " + allowance);
    expect(html).toContain('href="/developer"');
    expect(html).toContain('href="/enterprise"');
    expect(html.indexOf("Custom Enterprise")).toBeGreaterThan(html.indexOf("Free API"));
    expect(html.match(/Current plan/g)).toHaveLength(1);
  }
);
