import { requirePageSession } from "../../../lib/auth";
import { businessReviewContactEmail } from "../../../lib/business-verification";
import { CompanyGate } from "../../../components/app/company-gate";
import { PaymentAudit } from "../../../components/app/payment-audit";
import { hasCompanyAccess } from "../../../lib/workspace-profile";

export const dynamic = "force-dynamic";
export const metadata = { title: "Payment audit" };

export default async function AuditPage() {
  const session = await requirePageSession();
  if (!session.organization) return null;
  if (!hasCompanyAccess(session.organization, session.user.isAdmin)) {
    return <div className="product-page"><CompanyGate feature="Payment audit" next="/app/audit" contactEmail={businessReviewContactEmail()} /></div>;
  }
  return <div className="product-page"><PaymentAudit /></div>;
}
