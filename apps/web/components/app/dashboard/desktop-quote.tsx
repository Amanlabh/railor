"use client";

import { lazy, Suspense, useEffect, useRef, useState } from "react";
import type { QuickQuoteProps } from "../../price/quick-quote";
import { HeroVideo } from "../../marketing/home/hero-video";
import styles from "./dashboard.module.css";

const Calculator = lazy(() => import("../../price/quick-quote").then(module => ({ default: module.QuickQuote })));

export function DesktopQuote(props: Pick<QuickQuoteProps, "initial" | "currencies" | "entityCountry">) {
  const placeholder = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (ready || !placeholder.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting && !matchMedia("(max-width: 767px)").matches) setReady(true);
    }, { rootMargin: "220px" });
    observer.observe(placeholder.current);
    return () => observer.disconnect();
  }, [ready]);

  const fallback = <div ref={placeholder} className={styles.quotePlaceholder} aria-busy="true" aria-label="Loading prices" />;
  if (!ready) return fallback;
  return <>
    <div className={styles.quoteBackdrop} aria-hidden><HeroVideo showToggle={false} stillOnPhones /></div>
    <div className={styles.quoteInner}>
      <Suspense fallback={fallback}>
        <Calculator {...props} variant="app" compareBase="/app/prices" initialResult={null} />
      </Suspense>
    </div>
  </>;
}
