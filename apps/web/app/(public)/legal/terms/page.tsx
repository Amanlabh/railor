import { pageMetadata } from "../../../../lib/seo";
import PolicyReader from "../PolicyReader";
import { policies } from "../policies";

const policy = policies.terms;

export const metadata = pageMetadata({
  title: policy.title,
  description: policy.summary,
  path: "/legal/terms",
});

export default function Page() {
  return <PolicyReader kind="terms" policy={policy} />;
}
