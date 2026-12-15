import Link from "next/link";
import { SIGNUP_CREDIT_CENTS } from "@railor/database";
import styles from "./signup-credit-bar.module.css";

/** The thin strip above the home page. The amount is the one signup actually grants. */
export function SignupCreditBar({ signedIn }: { signedIn: boolean }) {
  const amount = `$${SIGNUP_CREDIT_CENTS / 100}`;
  return (
    <p className={styles.bar}>
      {/* Phones get the short line, so the link stays beside the text instead of dropping to a second row. */}
      <span className={styles.long}>Railor is giving {amount} in wallet credit to every new signup.</span>
      <span className={styles.short}>Get {amount} wallet credit when you join.</span>
      <Link href={signedIn ? "/app/wallet" : "/login?intent=start"}>{signedIn ? "open wallet" : "sign up"}</Link>
    </p>
  );
}
