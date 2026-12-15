/**
 * Proves to the official MCP Registry (registry.modelcontextprotocol.io) that Railor owns railor.xyz,
 * so the connector can be listed as xyz.railor/railor. Public by design: only the public key is here.
 * The registry fetches it from railor.xyz itself and follows no redirect; middleware keeps
 * /.well-known/* on the host it was asked on.
 */
export const dynamic = "force-static";

const PROOF = "v=MCPv1; k=ed25519; p=ZkA0y+E87Yz+Xz3y+KibpMQ/y0mBC6o+aROBdX0v4TM=";

export function GET() {
  return new Response(PROOF, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
