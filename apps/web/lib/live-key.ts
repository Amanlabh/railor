import "server-only";
import { randomBytes } from "node:crypto";

export function newLiveSecret() {
  return "rail_live_" + randomBytes(24).toString("base64url") + "_railor";
}
