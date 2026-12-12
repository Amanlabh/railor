import { z } from "zod";
import { sendMail } from "../../../../lib/mail";
import { consumeLimit, requestIdentity } from "../../../../lib/rate-limit";

const inquiry = z.object({
  email: z.string().trim().max(254).email(),
  message: z.string().trim().min(1).max(2500),
}).strict();

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json") ||
      request.headers.get("sec-fetch-site") === "cross-site" ||
      Number(request.headers.get("content-length")) > 16000) {
    return Response.json({ sent: false }, { status: 400 });
  }
  const input = inquiry.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ sent: false }, { status: 400 });
  const { email, message } = input.data;
  try {
    if (!await consumeLimit("crypto-tax-contact", requestIdentity(request), 4, 15 * 60_000) ||
        !await consumeLimit("crypto-tax-email", email.toLowerCase(), 4, 60 * 60_000)) {
      return Response.json({ sent: false }, { status: 429 });
    }
    const result = await sendMail({
      to: "anshitraj@railor.xyz",
      replyTo: email,
      subject: "Railor | Crypto tax enquiry",
      text: `Reply address (self-reported): ${email}\n\n${message}`,
    });
    if (result.sent) return Response.json({ sent: true });
  } catch {
    // Do not log correspondence or contact details.
  }
  return Response.json({ sent: false }, { status: 503 });
}
