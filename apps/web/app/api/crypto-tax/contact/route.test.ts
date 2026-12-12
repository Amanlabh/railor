import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";
import { sendMail } from "../../../../lib/mail";
import { consumeLimit } from "../../../../lib/rate-limit";

vi.mock("../../../../lib/mail", () => ({ sendMail: vi.fn() }));
vi.mock("../../../../lib/rate-limit", () => ({ consumeLimit: vi.fn(), requestIdentity: () => "visitor" }));

const valid = { email: "visitor@example.com", message: "I have a filing question." };
const submit = (body: object) => POST(new Request("https://www.railor.xyz/api/crypto-tax/contact", {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
}));

describe("crypto tax contact", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(consumeLimit).mockResolvedValue(true);
    vi.mocked(sendMail).mockResolvedValue({ sent: true });
  });
  it("sends only to the Railor inbox with the visitor as reply address", async () => {
    expect((await submit(valid)).status).toBe(200);
    expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({
      to: "anshitraj@railor.xyz", replyTo: valid.email, text: expect.stringContaining(valid.message),
    }));
  });
  it("requires valid input and disallows a supplied recipient", async () => {
    for (const changes of [{ message: " " }, { email: "invalid" }, { to: "other@example.com" }]) {
      expect((await submit({ ...valid, ...changes })).status).toBe(400);
    }
    expect(sendMail).not.toHaveBeenCalled();
  });
  it("limits submissions", async () => {
    vi.mocked(consumeLimit).mockResolvedValue(false);
    expect((await submit(valid)).status).toBe(429);
    expect(sendMail).not.toHaveBeenCalled();
  });
  it("reports a delivery failure", async () => {
    vi.mocked(sendMail).mockResolvedValue({ sent: false, error: "send_failed" });
    expect((await submit(valid)).status).toBe(503);
  });
});
