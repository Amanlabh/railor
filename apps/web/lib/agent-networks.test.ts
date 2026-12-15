import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
const { agentNetwork, ipv4ToInt, parseCidr, parseOpenAiPrefixes, resetAgentNetworks } = await import("./agent-networks");

const openAiFile = (prefixes: string[]) => new Response(JSON.stringify({ creationTime: "2026-12-10T00:00:00", prefixes: prefixes.map((ipv4Prefix) => ({ ipv4Prefix })) }));

beforeEach(() => resetAgentNetworks());

describe("agent networks", () => {
  it("parses IPv4 addresses and ranges, and refuses anything else", () => {
    expect(ipv4ToInt("1.2.3.4")).toBe(0x01020304);
    expect(ipv4ToInt("::ffff:10.0.0.1")).toBe(0x0a000001);
    for (const bad of ["", "anonymous", "1.2.3", "1.2.3.256", "2607:6bc0::1", "1.2.3.4.5"]) expect(ipv4ToInt(bad)).toBeNull();
    expect(parseCidr("160.79.104.0/21")).toEqual({ base: ipv4ToInt("160.79.104.0"), mask: 0xfffff800 });
    expect(parseCidr("10.0.0.0/33")).toBeNull();
    expect(parseOpenAiPrefixes({ prefixes: [{ ipv4Prefix: "1.2.3.0/28" }, { ipv6Prefix: "::/0" }, { ipv4Prefix: 7 }] })).toHaveLength(1);
    expect(parseOpenAiPrefixes(null)).toEqual([]);
  });

  it("knows Anthropic's published outbound ranges without fetching anything", async () => {
    const fetcher = vi.fn();
    expect(await agentNetwork("160.79.111.255", fetcher)).toBe("anthropic");
    expect(await agentNetwork("153.61.223.9", fetcher)).toBe("anthropic");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("loads OpenAI's two published files once, and matches only addresses inside them", async () => {
    const fetcher = vi.fn(async (url: string | URL | Request) => String(url).endsWith("chatgpt-connectors.json") ? openAiFile(["100.31.168.162/32"]) : openAiFile(["104.210.139.192/28"]));
    expect(await agentNetwork("104.210.139.200", fetcher as typeof fetch)).toBe("openai");
    expect(await agentNetwork("100.31.168.162", fetcher as typeof fetch)).toBe("openai");
    expect(await agentNetwork("104.210.139.208", fetcher as typeof fetch)).toBeNull();
    expect(await agentNetwork("203.0.113.7", fetcher as typeof fetch)).toBeNull();
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("treats an address as an ordinary caller while OpenAI's files cannot be read", async () => {
    const down = vi.fn(async () => new Response("unavailable", { status: 503 }));
    expect(await agentNetwork("104.210.139.200", down as typeof fetch)).toBeNull();
    expect(await agentNetwork("160.79.104.1", down as typeof fetch)).toBe("anthropic");
  });
});
