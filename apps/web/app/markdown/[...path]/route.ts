import { markdownCatalog, markdownIndex, renderDocument } from "../../../lib/public-markdown";
import { absoluteUrl } from "../../../lib/seo";

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const key = "/markdown/" + path.join("/");
  const doc = markdownCatalog.get(key);
  if (!doc && key !== "/markdown/index.md") return new Response("Unknown public document", { status: 404 });
  return new Response(doc ? renderDocument(doc) : markdownIndex(), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
      "Access-Control-Allow-Origin": "*",
      "X-Content-Type-Options": "nosniff",
      ...(doc ? { Link: `<${absoluteUrl(doc.path)}>; rel="canonical"` } : {}),
    },
  });
}
