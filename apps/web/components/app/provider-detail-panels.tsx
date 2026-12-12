"use client";

import { currencyFlagCode, Flag } from "@railor/ui";
import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  Plane, ArrowRightLeft, Clock3, FileBadge, Globe2, Landmark, Percent,
  ShieldCheck, Target, TrendingUp, TriangleAlert, Wallet, Tag, RefreshCw,
} from "lucide-react";
import type { PriceRow } from "@railor/core";
import {
  formatKycApprovalTime,
  kycDocumentRows,
  resolveKycVerifiers,
} from "../../lib/kyc-documents";
import {
  extractTransferLimits,
  formatCurrencyMoney,
  formatCurrencyRate,
  RichFactText,
} from "../../lib/format-provider-facts";
import { isUnquotedFxSpread } from "../../lib/fee-level";
import { benchmarkPayoutDifference } from "../../lib/price-cost";
import { localReceiveRail } from "../../lib/how-to-receive";
import { shortApproxDelivery } from "../../lib/price-display";
import { deliveryMinutes, isPartialPublishedReference } from "../../lib/price-sort";
import { isPlaceholder, providerFacts } from "../../lib/provider-facts";
import { VerificationDocuments, documentGroups } from "./verification-documents";
import { Explanation, PayoutBanner, SummaryBanner, TransferLimits } from "../price/provider-summary";
import ui from "../price/provider-summary.module.css";
import styles from "./price-check.module.css";

type Assessment = PriceRow["profileAssessment"];
const BOILERPLATE_NOTE = /^(?:Rate and fee as |Read from |The calculator used |Public .* funding|The website gives a standard|Includes .*?\. Confirm )/i;

function cleanLines(lines: Array<string | null | undefined>): string[] {
  return lines
    .map((line) => line?.trim())
    .filter((line): line is string => typeof line === "string" && line.length > 0 && !isPlaceholder(line) && !BOILERPLATE_NOTE.test(line));
}

export function hasKycContent(assessment: Assessment): boolean {
  const kyc = assessment?.kyc;
  const documents = kyc?.documents?.length ? kyc.documents : cleanLines(assessment?.verification ?? []);
  return Boolean(kyc?.approvalTime || documents.length);
}

export function hasDeliveryContent(
  row: PriceRow,
  assessment: Assessment,
  delivery?: string | null,
  receipt?: string | null,
  from?: string,
  to?: string,
): boolean {
  const payment = assessment?.payment;
  const facts = row.providerSlug ? providerFacts(row.providerSlug, { from: from ?? "", to: to ?? "" }) : null;
  const candidates = [
    delivery ?? facts?.delivery?.detail ?? facts?.delivery?.label ?? payment?.delivery?.label ?? row.delivery,
    ...(assessment?.settlement ?? []),
    assessment?.corridors,
    assessment?.purpose,
    payment?.receipt?.detail ?? receipt ?? (facts?.paperwork ? facts.paperwork.lines.join(" ") : null),
  ];
  return cleanLines(candidates).length > 0;
}

export function KycGuide({ assessment, provider }: { assessment: Assessment; provider: string }) {
  const [selection, setSelection] = useState("");
  const kyc = assessment?.kyc;
  const time = kyc?.approvalTime ?? null;
  const approvalDigits = time ? formatKycApprovalTime(time.label, time.detail) : null;
  const documents = kyc?.documents?.length ? kyc.documents : cleanLines(assessment?.verification ?? []);
  const rows = kycDocumentRows(documents, kyc?.documentsNote, { country: kyc?.country, scope: kyc?.scope });
  const sender = kyc?.appliesTo === "sender";
  const verifier = kyc ? resolveKycVerifiers(provider, kyc) : null;

  if (!time && !rows.length) return null;

  const groups = documentGroups(rows);
  const group = groups.find(g => g.name === selection) ?? groups[0];
  const business = groups.length > 0 || /business|compan|partnership|enterprise|KYB/i.test(kyc?.scope ?? "");
  return (
    <div className={ui.wrap}>
      <h2>{business ? "Business" : "Identity"} verification
        <Explanation label="About verification">
          {kyc?.scope} {time?.detail} {sender && "Your sender verifies. The recipient shares their bank or wallet details."}
        </Explanation>
      </h2>
      {time && approvalDigits && (
        <SummaryBanner title="Typical approval" value={approvalDigits} art="verification">
          {/full PDFs/i.test(time.detail) ? `After ${provider} receives complete PDFs` : sender ? "For the sender" : "After document submission"}
        </SummaryBanner>
      )}
      {verifier && <div className={ui.verified}>
        <ShieldCheck size={20} />Verified by {verifier.primary}
        {!!verifier.partners.length && <Explanation label="Verification partners">{verifier.partners.join(", ")}</Explanation>}
      </div>}
      {sender && <p>Your sender verifies. The recipient shares bank or wallet details.</p>}
      {rows.length > 0 && <VerificationDocuments key={group?.name ?? provider} rows={group?.rows ?? rows}
        groups={groups} selected={group?.name} onChange={setSelection} />}
    </div>
  );
}

export function FeesAndLimits({
  row,
  assessment,
  feeTax,
  method,
  from,
  to,
  amount,
  reference,
}: {
  row: PriceRow;
  assessment: Assessment;
  feeTax?: string | null;
  method: string | null;
  from: string;
  to: string;
  amount: number;
  reference: number | null;
  provider?: string;
}) {
  const facts = row.providerSlug ? providerFacts(row.providerSlug, { from, to }) : null;
  const gap = reference && row.recipientAmount != null ? benchmarkPayoutDifference(row.recipientAmount, amount, reference, to) : null;

  const feeCurrency = row.feeCurrency ?? from;
  const hasFeeValue = row.feeAmount != null || Boolean(row.feeBreakdown && !isPlaceholder(row.feeBreakdown));

  const rawLimitLines = cleanLines(
    facts?.limits?.lines?.length
      ? facts.limits.lines
      : assessment?.limits
        ? [assessment.limits]
        : [],
  );
  const limitsSummary = rawLimitLines.length ? extractTransferLimits(rawLimitLines, { from, to, amount }) : null;

  const taxLines = cleanLines([
    feeTax && !isPlaceholder(feeTax) && feeTax !== assessment?.fees ? feeTax : null,
    ...(facts?.tax?.lines ?? []),
  ]);
  const dedupedTax = Array.from(new Set(taxLines));

  const missingItems = cleanLines(row.missing ?? []);

  const unquotedFx = isUnquotedFxSpread(row);
  const partialRef = isPartialPublishedReference(row);

  // Only show a net conversion amount when both the fee currency and payout reconcile.
  const net = row.feeAmount != null && feeCurrency === from ? amount - row.feeAmount : null;
  const reconciles = net != null && net >= 0 && row.rate != null && row.recipientAmount != null &&
    Math.abs(row.rate * net - row.recipientAmount) < 0.011 && !unquotedFx && !partialRef;
  const feePct = row.feeAmount != null && amount > 0 && feeCurrency === from && row.feeAmount > 0
    ? (row.feeAmount / amount * 100).toFixed(2) : null;
  const tax = dedupedTax.filter((line, i) => !i || !/no GST/i.test(line) || !/no GST/i.test(dedupedTax[0]!));
  const funding = [
    method && !isPlaceholder(method) ? method : null,
    row.side === "payer" ? "Sender pays the fee" : row.side === "recipient" ? "Fee deducted from payout" : null,
  ].filter(Boolean).join(" · ");
  return (
    <div className={ui.wrap}>
      <h2>Fees &amp; limits</h2>
      {row.recipientAmount != null && <PayoutBanner fees title={row.partial || row.basis === "market_estimate" ? "Reference amount" : row.basis === "exact" ? "Recipient gets" : "Estimated payout"}
        recipient={row.recipientAmount} from={from} to={to} amount={amount} />}
      <h2>Transfer breakdown</h2>
      <dl className={ui.breakdown}>
        <div><dt><Wallet />You send</dt><dd>{formatCurrencyMoney(amount, from)}</dd></div>
        {hasFeeValue && <div>
          <dt><Tag />Transfer fee{feePct && Number(feePct) > 0 ? ` (${feePct}%)` : ""}
            {row.feeAmount != null && row.feeBreakdown && !isPlaceholder(row.feeBreakdown) &&
              <Explanation label="Fee calculation">{row.feeBreakdown}</Explanation>}
          </dt>
          <dd>{row.feeAmount != null ? formatCurrencyMoney(reconciles ? -row.feeAmount : row.feeAmount, feeCurrency) : row.feeBreakdown}
            {unquotedFx && " + FX spread"}</dd>
        </div>}
        {reconciles && <div><dt><RefreshCw />Amount converted</dt><dd>{formatCurrencyMoney(net, from)}</dd></div>}
        {row.rate != null && <div><dt><ArrowRightLeft />Exchange rate</dt><dd>1 {from} = {formatCurrencyRate(row.rate, to)}</dd></div>}
        {gap?.kind === "cost" && <div className={ui.benchmark}>
          <dt><TrendingUp />{unquotedFx || partialRef ? "Reference gap" : gap.costMinor < 0 ? "Above mid-market" : gap.costMinor ? "Below mid-market" : "At mid-market"}
            <Explanation label="Mid-market comparison">The difference between your payout and the full amount converted at the mid-market rate. This includes fees already deducted.</Explanation>
          </dt>
          <dd>{unquotedFx || (partialRef && !gap.costMinor) ? "FX spread extra" : formatCurrencyMoney(Math.abs(gap.costMinor) / 100, to)}</dd>
        </div>}
      </dl>
      {funding && <p className={ui.funding}><Landmark size={17} />{funding}</p>}
      {row.shortfall != null && row.shortfall > 0 && <p>{formatCurrencyMoney(row.shortfall, to)} below the top quote</p>}
      <TransferLimits limits={limitsSummary} />
      {tax.length > 0 && <section className={ui.callout}>
        <Percent /><div><h3>Taxes</h3>{tax.map(line => <p key={line}><RichFactText text={line} /></p>)}</div>
      </section>}
      {missingItems.length > 0 && <section className={ui.callout}>
        <TriangleAlert /><div><h3>Still to confirm</h3>{missingItems.map(line => <p key={line}>{line}</p>)}</div>
      </section>}
    </div>
  );
}

const FALLBACK_CURRENCY_CODES = new Set([
  "USD", "EUR", "GBP", "INR", "AUD", "CAD", "SGD", "AED", "JPY", "CHF",
  "HKD", "NZD", "CNY", "MXN", "BRL", "PHP", "THB", "MYR", "ZAR", "NGN",
  "KES", "PKR", "BDT", "NPR", "SAR", "QAR", "KWD", "SEK", "NOK", "DKK",
  "PLN", "TRY", "IDR", "KRW",
]);

function extractCurrencyCodes(text: string | null): string[] {
  if (!text) return [];
  const isoSet = typeof Intl.supportedValuesOf === "function"
    ? new Set(Intl.supportedValuesOf("currency"))
    : FALLBACK_CURRENCY_CODES;
  const matches = text.match(/\b[A-Z]{3}\b/g) ?? [];
  return Array.from(new Set(matches.filter((code) => isoSet.has(code))));
}

/** Visual delivery timing, payout rails, and post-payout settlement proof (without duplicating KYC onboarding docs or Fees & taxes). */
export function DeliveryAndPaperwork({
  row,
  assessment,
  delivery,
  receipt,
  from,
  to,
}: {
  row: PriceRow;
  assessment: Assessment;
  delivery?: string | null;
  receipt?: string | null;
  from?: string;
  to?: string;
}) {
  const reduce = useReducedMotion();
  const payment = assessment?.payment;
  const facts = row.providerSlug ? providerFacts(row.providerSlug, { from: from ?? "", to: to ?? "" }) : null;
  const upperFrom = from?.trim().toUpperCase() || "";
  const upperTo = to?.trim().toUpperCase() || "";

  const deliveryHeadline = row.delivery ?? payment?.delivery?.label ?? facts?.delivery?.label ?? null;
  const deliveryDetail = cleanLines([delivery ?? facts?.delivery?.detail])[0] ?? null;
  const settlementLines = cleanLines(assessment?.settlement ?? []);
  const corridors = cleanLines([assessment?.corridors])[0] ?? null;
  const purpose = cleanLines([assessment?.purpose])[0] ?? null;
  const receiptText = cleanLines([
    payment?.receipt?.detail ?? receipt ?? (facts?.paperwork ? facts.paperwork.lines.join(" ") : null),
  ])[0] ?? null;

  if (!deliveryHeadline && !deliveryDetail && !settlementLines.length && !corridors && !purpose && !receiptText) {
    return null;
  }

  const timingLabel = deliveryHeadline ?? deliveryDetail ?? null;
  const mins = deliveryMinutes(timingLabel);

  const speedStatusLabel = !Number.isFinite(mins)
    ? null
    : mins <= 15
      ? "Instant"
      : mins <= 1440
        ? "Under 24h"
        : "Standard";

  const shortSpeed = deliveryHeadline ?? (deliveryDetail ? (shortApproxDelivery(deliveryDetail) || "Varies by rail") : null);
  const proofLabel = payment?.receipt?.label ?? (receiptText ? "Remittance proof" : null);
  const origin = currencyFlagCode(upperFrom);
  const destination = currencyFlagCode(upperTo);
  const codes = extractCurrencyCodes(corridors);
  const receiving = row.side === "recipient";
  const rows = [
    { icon: Clock3, label: "Delivery speed", value: shortSpeed, details: deliveryDetail && deliveryDetail !== shortSpeed ? [deliveryDetail] : [] },
    { icon: Landmark, label: "Payout rail", value: upperTo && (settlementLines.length || timingLabel) ? localReceiveRail(upperTo) : null,
      details: [...new Set([...(upperTo && (settlementLines.length || timingLabel) ? [upperTo + " bank"] : []), ...settlementLines])] },
    { icon: FileBadge, label: "Settlement proof", value: proofLabel, details: receiptText ? [receiptText] : [] },
    { icon: Globe2, label: "Supported routes", value: codes.length >= 2 ? codes.join(", ") : corridors,
      details: codes.length >= 2 && corridors ? [corridors] : [] },
    { icon: Target, label: "Eligible purpose", value: purpose, details: [] },
  ];

  return (
    <section className={styles.settlement} aria-label="Delivery & settlement">
      <header><h3>Delivery &amp; settlement</h3>{speedStatusLabel && <small>{speedStatusLabel}</small>}</header>
      {upperFrom && upperTo && (
        <div className={styles.routeMap}>
          {origin && <Flag code={origin} size={32} round />}
          <div><strong>{upperFrom}</strong><small>{receiving ? "Client pays" : "Sender pays"}</small></div>
          <div className={styles.flight} aria-hidden>
            <motion.span initial={reduce ? false : { x: -22, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: .45 }}>
              <Plane size={19} fill="currentColor" />
            </motion.span>
          </div>
          <div><strong>{upperTo}</strong><small>{receiving ? "You receive" : "Recipient gets"}</small></div>
          {destination && <Flag code={destination} size={32} round />}
        </div>
      )}
      {rows.map(({ icon: Icon, label, value, details }) => {
        if (!value && !details.length) return null;
        const line = <><Icon size={17} aria-hidden /><strong>{label}</strong><span>{value ?? "View details"}</span></>;
        return details.length ? (
          <details key={label}>
            <summary className={styles.routeLine}>{line}</summary>
            {details.map(detail => <p key={detail}><RichFactText text={detail} /></p>)}
          </details>
        ) : <div key={label} className={styles.routeLine}>{line}</div>;
      })}
    </section>
  );
}
