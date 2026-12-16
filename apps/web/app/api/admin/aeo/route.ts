import { isOperatorRequest } from "../../../../lib/operator-page";
import { prune, report, saveSample, startExperiment } from "../../../../aeo/store";

export const dynamic = "force-dynamic";
export async function GET() {
  if (!(await isOperatorRequest())) return new Response(null, { status: 403 });
  await prune();
  return Response.json(await report(), { headers: { "Cache-Control": "private, no-store" } });
}
export async function POST(req: Request) {
  if (!(await isOperatorRequest())) return new Response(null, { status: 403 });
  const body = await req.json().catch(() => null);
  if (body?.action === "start") await startExperiment();
  else if (!(await saveSample(body))) return new Response(null, { status: 400 });
  return new Response(null, { status: 204 });
}
