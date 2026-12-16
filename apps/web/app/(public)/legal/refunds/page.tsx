import { pageMetadata } from "../../../../lib/seo";
import PolicyReader from "../PolicyReader";
import { policies } from "../policies";

const policy = policies.refunds;

export const metadata = pageMetadata({
  title: policy.title,
  description: policy.summary,
  path: "/legal/refunds",
});

export default function Page() {
  return <PolicyReader kind="refunds" policy={policy} />;
}
