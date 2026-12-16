/**
 * Proves to OpenAI's plugin portal (ChatGPT and Codex directory) that Railor owns the host of its
 * MCP server, https://www.railor.xyz/api/mcp. OpenAI wants exactly the token as plain text, no JSON
 * and no other text. Public by design: the token only links this domain to Railor's plugin draft.
 * Middleware keeps /.well-known/* on the host it was asked on.
 */
export const dynamic = "force-static";

const TOKEN = "33xY5i9ddt7Vu5bM5DyXE1WisD4mk2-49MTyWnzQbpw";

export function GET() {
  return new Response(TOKEN, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=300" } });
}
