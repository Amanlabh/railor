import { authorized, saveSample, prune } from "../../../../aeo/store";

export async function POST(req: Request) {
  if (!authorized(req.headers.get("authorization"))) return new Response(null, { status: 401 });
  const raw = await req.text();
  if (raw.length > 60000) return new Response(null, { status: 413 });
  await prune();
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 400 });
  }
  return new Response(null, { status: (await saveSample(body, true)) ? 204 : 400 });
}
