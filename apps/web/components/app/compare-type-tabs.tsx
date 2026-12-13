import Link from "next/link";
import { CreditCard, ArrowLeftRight } from "lucide-react";
import styles from "./provider-workspace.module.css";

/** Money-moving providers and payment gateways are compared on different things. */
export function CompareTypeTabs({ type }: { type: "providers" | "gateways" }) {
  return (
    <nav className={styles.modeTabs} aria-label="What to compare">
      <Link href="/app/compare" aria-current={type === "providers" ? "page" : undefined} className="press"><ArrowLeftRight size={14} aria-hidden />Transfer providers</Link>
      <Link href="/app/compare?type=gateways" aria-current={type === "gateways" ? "page" : undefined} className="press"><CreditCard size={14} aria-hidden />Payment gateways</Link>
    </nav>
  );
}
