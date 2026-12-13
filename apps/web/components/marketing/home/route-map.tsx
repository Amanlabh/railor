import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProviderGlobe } from "./provider-globe";
import styles from "./home.module.css";

/** The interactive globe: every company whose head office we know, pinned to its city. */
export function RouteMapSection() {
  return (
    <section className={styles.mapSection} aria-labelledby="routes-title">
      <div className={styles.container}>
        <h2 id="routes-title" className="sr-only">Payment provider map</h2>
        <ProviderGlobe />
        <Link href="/providers" className={styles.mapLink}>All providers <ArrowRight size={14} aria-hidden /></Link>
      </div>
    </section>
  );
}
