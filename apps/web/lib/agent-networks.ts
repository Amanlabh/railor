import "server-only";

/**
 * Networks that AI assistants call Railor from, as their operators publish them.
 *
 * ChatGPT (GPT Actions, connectors, MCP, and pages it opens for a user) and Claude
 * (MCP connectors) send every user's requests from a small set of shared
 * addresses. A per-address limit would make all their users share one "No key"
 * allowance, so a request from these networks gets the "AI assistant" tier instead.
 *
 * This identifies the operator's network, not a user: it only decides which
 * public allowance applies, never access to a workspace. It is safe only because
 * the caller's address is read from the end of X-Forwarded-For, where Google's
 * load balancer writes it (see requestIdentityFromHeaders), so it cannot be forged.
 */
export type AgentNetwork = "openai" | "anthropic";

/** https://platform.claude.com/docs/en/api/ip-addresses: fixed outbound addresses, changed only with notice. */
const ANTHROPIC_OUTBOUND = ["160.79.104.0/21", "153.61.208.0/20"];

/** https://developers.openai.com/api/docs/guides/ip-addresses and /api/docs/bots: OpenAI asks users to fetch these regularly. */
const OPENAI_RANGE_FILES = ["https://openai.com/chatgpt-connectors.json", "https://openai.com/chatgpt-user.json"];

const REFRESH_MS = 6 * 60 * 60_000;
const RETRY_MS = 5 * 60_000;
const FETCH_TIMEOUT_MS = 3_000;

type Range = { base: number; mask: number };

/** Parses "a.b.c.d/n" to a comparable base and mask; null for anything else (including IPv6). */
export function parseCidr(cidr: string): Range | null {
  const [address, bitsText] = cidr.trim().split("/");
  const base = ipv4ToInt(address ?? "");
  const bits = Number(bitsText ?? 32);
  if (base === null || !Number.isInteger(bits) || bits < 0 || bits > 32) return null;
  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
  return { base: (base & mask) >>> 0, mask };
}

/** "1.2.3.4" (or the IPv4-mapped "::ffff:1.2.3.4") as an unsigned 32-bit number; null otherwise. */
export function ipv4ToInt(address: string): number | null {
  const plain = address.trim().replace(/^::ffff:/i, "");
  const parts = plain.split(".");
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const octet = Number(part);
    if (octet > 255) return null;
    value = value * 256 + octet;
  }
  return value >>> 0;
}

const inRanges = (ip: number, ranges: Range[]) => ranges.some(({ base, mask }) => ((ip & mask) >>> 0) === base);

const anthropicRanges = ANTHROPIC_OUTBOUND.map(parseCidr).filter((range): range is Range => range !== null);
let openaiRanges: Range[] = [];
let openaiCheckedAt = 0;
let openaiLoading: Promise<void> | null = null;

/** Reads OpenAI's published prefixes. A failed file keeps the previous list, so an outage never drops ChatGPT to "No key". */
export function parseOpenAiPrefixes(body: unknown): Range[] {
  const prefixes = (body as { prefixes?: Array<{ ipv4Prefix?: unknown }> } | null)?.prefixes;
  if (!Array.isArray(prefixes)) return [];
  return prefixes.map((entry) => (typeof entry?.ipv4Prefix === "string" ? parseCidr(entry.ipv4Prefix) : null)).filter((range): range is Range => range !== null);
}

async function refreshOpenAi(fetcher: typeof fetch): Promise<void> {
  const lists = await Promise.all(OPENAI_RANGE_FILES.map(async (url) => {
    try {
      const response = await fetcher(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS), headers: { Accept: "application/json" } });
      return response.ok ? parseOpenAiPrefixes(await response.json()) : null;
    } catch {
      return null;
    }
  }));
  const loaded = lists.filter((list): list is Range[] => list !== null && list.length > 0);
  if (loaded.length === OPENAI_RANGE_FILES.length) {
    openaiRanges = loaded.flat();
    openaiCheckedAt = Date.now();
  } else {
    // Keep what we had; try again sooner than a full refresh.
    if (loaded.length && !openaiRanges.length) openaiRanges = loaded.flat();
    openaiCheckedAt = Date.now() - REFRESH_MS + RETRY_MS;
  }
}

async function currentOpenAiRanges(fetcher: typeof fetch): Promise<Range[]> {
  if (Date.now() - openaiCheckedAt >= REFRESH_MS && !openaiLoading) {
    openaiLoading = refreshOpenAi(fetcher).finally(() => { openaiLoading = null; });
  }
  // Wait only when nothing is loaded yet (the first request after a cold start); otherwise refresh in the background.
  if (!openaiRanges.length && openaiLoading) await openaiLoading;
  return openaiRanges;
}

/** Which AI assistant's published network an address belongs to, if any. */
export async function agentNetwork(address: string, fetcher: typeof fetch = fetch): Promise<AgentNetwork | null> {
  const ip = ipv4ToInt(address);
  if (ip === null) return null;
  if (inRanges(ip, anthropicRanges)) return "anthropic";
  if (inRanges(ip, await currentOpenAiRanges(fetcher))) return "openai";
  return null;
}

/** For tests: forget loaded ranges. */
export function resetAgentNetworks() {
  openaiRanges = [];
  openaiCheckedAt = 0;
  openaiLoading = null;
}
