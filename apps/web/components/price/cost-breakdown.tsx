"use client";

import type { ReactNode } from "react";
import { ArrowRightLeft, Banknote, Coins, FileText, Landmark, Send, Smartphone, Wallet } from "lucide-react";
import { benchmarkPayoutDifference, formatPayoutDifference } from "../../lib/price-cost";
import { currencySymbol, formatCurrencyMoney, type ExtractedLimitsSummary } from "../../lib/format-provider-facts";
import { Explanation, PayoutBanner, TransferLimits } from "./provider-summary";
import { FEE_GAUGE_MAX_BPS, FEE_LOW_BPS, FEE_MODERATE_BPS } from "../../lib/fee-level";
import type { OverviewJourney, OverviewStepIcon } from "../../lib/overview-journey";
import styles from "./provider-summary.module.css";

function fmt(value: number, digits = 2) {
  return value.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

/** Adaptive precision for FX rates so low-unit pairs (e.g. JPY→GBP 0.004753 vs 0.004791) never collapse to identical 4-decimal numbers. */
function fmtRate(value: number): string {
  const abs = Math.abs(value);
  const digits = abs === 0 ? 4 : abs >= 0.05 ? 4 : abs >= 0.005 ? 5 : abs >= 0.0005 ? 6 : abs >= 0.00005 ? 7 : 8;
  return fmt(value, digits);
}

export function costPosition(bps: number) {
  return Math.min(100, Math.max(0, bps * 100 / FEE_GAUGE_MAX_BPS));
}

function stepIcon(icon: OverviewStepIcon) {
  switch (icon) {
    case "wallet":
      return Wallet;
    case "bank":
      return Landmark;
    case "phone":
      return Smartphone;
    case "cash":
      return Banknote;
    default:
      return Send;
  }
}

export interface CostBreakdownProps {
  amount: number;
  from: string;
  to: string;
  recipient: number | null;
  rate: number | null;
  midRate: number | null;
  complete: boolean;
  unquotedFxSpread?: boolean;
  partialReference?: boolean;
  receiveLabel: string;
  providerSlug: string;
  providerName: string;
  providerLogo?: string;
  limitsSummary?: ExtractedLimitsSummary | null;
  journey: OverviewJourney;
  onViewFees?: () => void;
  gatewayFees?: ReactNode;
}

export function CostBreakdown({
  amount, from, to, recipient, rate, midRate, complete, unquotedFxSpread, partialReference,
  receiveLabel, providerName, limitsSummary, journey, gatewayFees, onViewFees,
}: CostBreakdownProps) {
  const gatewayFee = gatewayFees !== undefined;
  const comparison = benchmarkPayoutDifference(recipient, amount, midRate, to);
  const bps = comparison.kind === "cost" ? comparison.bps : 0;
  const better = bps < 0;
  const level = better || bps <= FEE_LOW_BPS ? "low" : bps <= FEE_MODERATE_BPS ? "moderate" : "high";
  const levelLabel = better
    ? "Better than mid-market"
    : complete || gatewayFee
      ? { low: "Low cost", moderate: "Moderate cost", high: "High cost" }[level]
      : partialReference
        ? { low: "Stated fee only", moderate: "Moderate gap", high: "Large gap" }[level]
        : { low: "Small gap", moderate: "Moderate gap", high: "Large gap" }[level];
  const effective = rate ?? (recipient !== null && amount > 0 ? recipient / amount : null);

  const showUnquotedFx = unquotedFxSpread || (partialReference && comparison.kind === "cost" && !comparison.costMinor);
  const collection = journey.kind === "collection";
  const heading = collection ? "How you get paid" : journey.heading;
  return (
    <div className={styles.wrap}>
      <h2>{providerName} overview</h2>
      <PayoutBanner title={receiveLabel} recipient={recipient} amount={amount} from={from} to={to} gateway={gatewayFee} />
      {effective !== null && !gatewayFee && (
        <div className={styles.rate}>
          <h3><ArrowRightLeft />{rate == null ? "Effective rate" : "Exchange rate"}</h3>
          <strong>{currencySymbol(from)}1 = {currencySymbol(to)}{fmtRate(effective)}</strong>
        </div>
      )}
      {gatewayFees}
      {showUnquotedFx ? (
        <section className={styles.card}>
          <div className={styles.bar}><h3>FX spread quoted by provider</h3><span className={styles.badge} data-tone="moderate">FX unquoted</span></div>
          <p className={styles.note}>The provider does not publish its live FX spread. Check the final rate before sending.</p>
        </section>
      ) : comparison.kind === "cost" && (
        <section className={styles.card}>
          <div className={styles.bar}>
            <h3><Coins />{gatewayFee ? "Cost of this payment" : complete ? "Total cost" : partialReference ? "Stated fee gap vs mid-market" : "Payout gap"}
              <Explanation label="About this cost">
                100 basis points (bps) = 1%. {gatewayFee ? "This compares the net payout with the original payment." : `Mid-market rate: 1 ${from} = ${fmtRate(midRate!)} ${to}. This compares the payout with the same transfer at that rate.`}
              </Explanation>
            </h3>
            <span className={styles.badge} data-tone={level}>{levelLabel}</span>
          </div>
          <div className={styles.cost}>
            <strong>{(Math.abs(bps) / 100).toFixed(2)}%{better ? " better" : !complete && gatewayFee ? " or more" : partialReference ? " stated fee gap" : ""}</strong>
            <span>{bps < 0 ? "−" : ""}{Math.abs(bps).toLocaleString("en-US")} bps</span>
          </div>
          <div className={styles.track} aria-hidden><i style={{ left: costPosition(bps) + "%" }} data-tone={level}/></div>
          <div className={styles.foot}>
            <span>{gatewayFee ? formatCurrencyMoney(Math.abs(comparison.costMinor) / 100, to) + (complete ? " taken" : " or more taken") : formatPayoutDifference(comparison)}</span>
            {onViewFees && <button type="button" onClick={onViewFees}>View fees ›</button>}
          </div>
          {!complete && <p className={styles.note}>{gatewayFee ? "The exchange margin is excluded." : partialReference ? "This reflects only the stated upfront fee. The FX spread may add to the cost." : "Some fees are unknown. This compares the visible payout only."}</p>}
        </section>
      )}
      {!gatewayFee && <TransferLimits limits={limitsSummary} fallbackProvider={providerName} />}
      <section className={styles.timeline}>
        <h2>{heading}</h2>
        {!collection && <p>{journey.requirementLabel} · {journey.whereBadge}</p>}
        <ol>
          {journey.steps.map((step, index) => {
            const Icon = collection && !index ? FileText : step.highlightProvider ? ArrowRightLeft : stepIcon(step.icon);
            return <li key={step.title}>
              <span><Icon size={18} /></span>
              <div><strong>{step.title}</strong><p>{step.detail}</p>
                {index === 2 && journey.proof && <span className={styles.badge}><FileText />{journey.proof}
                  {journey.proof.match(/FIRA/i) && <Explanation label="About FIRA">Foreign Inward Remittance Advice records a payment received from abroad. An eFIRA is the electronic version.</Explanation>}
                </span>}
              </div>
            </li>;
          })}
        </ol>
      </section>
    </div>
  );
}
