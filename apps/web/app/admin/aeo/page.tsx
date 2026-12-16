import { isOperatorRequest } from "../../../lib/operator-page";
import Visibility from "../../../aeo/Visibility";

export const dynamic = "force-dynamic";
export const metadata = { title: "Operations · AI visibility" };
export default async function Page() {
  if (!(await isOperatorRequest())) return null;
  return <Visibility />;
}
