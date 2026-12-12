"use client";

import { useState, type ReactNode } from "react";
import { ProviderHistoryChart } from "./provider-history-chart";
import { RateHistoryChart } from "./rate-history-chart";
import styles from "./provider-history.module.css";

/** History for a fiat pair: what arrived through each provider by day, or the plain exchange rate. */
export function PriceHistoryTabs({ from, to, amount, profile, footer }: { from: string; to: string; amount: number; profile?: string; footer?: ReactNode }) {
  const [view, setView] = useState<"arrives" | "rate">("arrives");
  const tabs = (
      <div className={styles.tabs} role="group" aria-label="History view">
        <button type="button" aria-pressed={view === "arrives"} onClick={() => setView("arrives")}>Payout</button>
        <button type="button" aria-pressed={view === "rate"} onClick={() => setView("rate")}>FX rate</button>
      </div>
  );
  return (
    <div className={styles.tabsWrap}>
      {view === "arrives" ? <ProviderHistoryChart tabs={tabs} from={from} to={to} amount={amount} profile={profile} /> :
        <>{tabs}<RateHistoryChart mode="bank" from={from} to={to} amount={amount} /></>}
      {footer}
    </div>
  );
}
