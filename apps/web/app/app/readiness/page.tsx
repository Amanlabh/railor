import { redirect } from "next/navigation";
import { requirePageSession } from "../../../lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard" };

/** The standalone self-reported checklist is no longer part of workspace setup. */
export default async function ReadinessPage() {
  await requirePageSession();
  redirect("/app");
}
