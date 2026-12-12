"use client";

import { useEffect, useMemo, useState, type KeyboardEvent, type ReactNode } from "react";
import { CalendarDays, RefreshCw } from "lucide-react";
import type { ProviderHistory, ProviderHistoryDay } from "../../lib/provider-history";
import { ProviderLogo } from "../app/provider-logo";
import { ChartSkeleton } from "../loaders";
import { currencySymbol, formatCurrencyMoney } from "../../lib/format-provider-facts";
import styles from "./provider-history.module.css";

const RANGES = [[7, "1W"], [30, "1M"], [90, "3M"]] as const;
type Range = (typeof RANGES)[number][0];
const whole = (value: number) => value.toLocaleString("en-US", { maximumFractionDigits: 0 });
export function formatRate(value: number): string {
  const abs = Math.abs(value);
  const digits = abs === 0 ? 4 : abs >= 0.05 ? 4 : abs >= 0.005 ? 5 : abs >= 0.0005 ? 6 : abs >= 0.00005 ? 7 : 8;
  return value.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
export function formatAxisTick(value: number, span: number, max: number): string {
  if (span < 0.1) return value.toLocaleString("en-US", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  if (max < 100 || span < 10) return value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (span < 100) return value.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return whole(value);
}
const dateLabel = (date: string, long = false) => new Date(date + "T12:00:00Z").toLocaleDateString("en-US", long ? { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" } : { month: "short", day: "numeric", timeZone: "UTC" });

const COLORS = ["#1870f4", "#7545e5", "#ce5a00", "#008374"];
type Quote = ProviderHistoryDay["quotes"][number];

// Rank only the selected day's recorded quotes. Keep each provider's identity across the full window.
export function leadingQuotes(day: ProviderHistoryDay): Quote[] {
  const unique = new Map<string, Quote>();
  for (const quote of day.quotes) {
    if (!Number.isFinite(quote.recipientAmount) || quote.recipientAmount <= 0) continue;
    const prior = unique.get(quote.providerSlug);
    if (!prior || prior.recipientAmount < quote.recipientAmount) unique.set(quote.providerSlug, quote);
  }
  return [...unique.values()].sort((a, b) => b.recipientAmount - a.recipientAmount).slice(0, COLORS.length);
}

/** Path segments that break wherever a day has no value. */
function segments(values: Array<number | null>, x: (index: number) => number, y: (value: number) => number): string[] {
  const paths: string[] = [];
  let current = "";
  values.forEach((value, index) => {
    if (value === null) { if (current) paths.push(current); current = ""; return; }
    current += `${current ? "L" : "M"}${x(index).toFixed(2)},${y(value).toFixed(2)}`;
  });
  if (current) paths.push(current);
  return paths;
}

export function ProviderHistoryChart({ from, to, amount, profile = "personal", tabs }: { tabs?: ReactNode; from: string; to: string; amount: number; profile?: string }) {
  const [range, setRange] = useState<Range>(30);
  const key = new URLSearchParams({ from, to, amount: String(amount), profile, days: String(range) }).toString();
  const [response, setResponse] = useState<{ key: string; data?: ProviderHistory; error?: string } | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/prices/provider-history?" + key, { signal: controller.signal }).then(async (res) => {
      const body = await res.json();
      if (!res.ok || !Array.isArray(body.days)) throw new Error(body.error ?? "Price history couldn’t load.");
      if (!controller.signal.aborted) setResponse({ key, data: body });
    }).catch((error) => { if (!controller.signal.aborted) setResponse({ key, error: error.message }); });
    return () => controller.abort();
  }, [key, retry]);

  const data = response?.key === key ? response.data : undefined;
  const error = response?.key === key ? response.error : undefined;

  return (
    <section className={styles.chart} aria-label={`What arrives from ${from} to ${to}, by day`} aria-busy={!data && !error}>
      <header className={styles.header}>
        <div>
          <h2>Payout history</h2>
          <p>{formatCurrencyMoney(data?.amount ?? amount, from, { trimZeroCents: true })} {from} → {to} after fees</p>
          {data && data.amount !== data.requested && <small>Closest recorded amount to {formatCurrencyMoney(data.requested, from)}.</small>}
        </div>
      </header>
      <div className={styles.tools}>
        {tabs}
        <div className={styles.periods} role="group" aria-label="History range">
          {RANGES.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={range === value} aria-label={`Last ${value} days`} onClick={() => { if (range !== value) { setResponse(null); setRange(value); } }}>{label}</button>
          ))}
        </div>
      </div>
      {!data && !error ? (
        <ChartSkeleton label={`Loading ${from} → ${to} price history`} />
      )
        : error || !data ? <div className={styles.state} role="status"><strong>History unavailable</strong><p>{error}</p><button type="button" onClick={() => { setResponse(null); setRetry((value) => value + 1); }}><RefreshCw size={14} />Try again</button></div>
          : <ProviderHistoryPlot key={key} data={data} />}
    </section>
  );
}

export function ProviderHistoryPlot({ data }: { data: ProviderHistory }) {
  const { days, from, to } = data;
  const dates = useMemo(() => days.flatMap((day, i) => leadingQuotes(day).length ? [i] : []), [days]);
  const [pinned, setPinned] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  if (!dates.length) return <div className={styles.state} role="status">
    <strong>No provider quotes recorded</strong>
    <p>Try a longer period or check the FX rate.</p>
  </div>;

  const selected = hover ?? pinned ?? dates.at(-1)!;
  const day = days[selected]!;
  const quotes = leadingQuotes(day);
  const best = quotes[0]!;
  const lines = quotes.map((quote, i) => ({
    quote, color: COLORS[i]!,
    values: days.map(d => {
      const value = d.quotes.find(q => q.providerSlug === quote.providerSlug)?.recipientAmount;
      return value && Number.isFinite(value) && value > 0 ? value : null;
    }),
  }));
  const mid = days.map(d => d.midMarket);
  const values = [...lines.flatMap(line => line.values), ...mid].filter((v): v is number => v !== null);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = Math.max((max - min) * 0.12, max * 0.002);
  const low = min - pad;
  const high = max + pad;
  const x = (index: number) => days.length === 1 ? 50 : index * 100 / (days.length - 1);
  const y = (value: number) => (high - value) * 100 / (high - low);
  const ticks = Array.from({length: 4}, (_, i) => low + (high - low) * (i + 0.5) / 4);
  const dateTicks = [...new Set(ticks.map((_, i) => Math.round(i * (days.length - 1) / 3)))];
  const inspect = (clientX: number, element: HTMLElement) => {
    const rect = element.getBoundingClientRect();
    const at = (clientX - rect.left) / rect.width * (days.length - 1);
    return dates.reduce((a, b) => Math.abs(b - at) < Math.abs(a - at) ? b : a);
  };
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const at = dates.indexOf(selected);
    const next = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: dates.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setHover(null);
    setPinned(dates[Math.max(0, Math.min(next, dates.length - 1))]!);
  };
  // Keep marks 30px apart even for identical payouts.
  const marks = lines.map(line => {
    const last = line.values.reduce<number>((index, value, i) => value === null ? index : i, 0);
    return { ...line, last, top: y(line.values[last]!) };
  }).sort((a, b) => a.top - b.top);
  marks.forEach((m, i) => { m.top = Math.min(92 - (marks.length - i - 1) * 17, Math.max(m.top, i ? marks[i-1]!.top + 17 : 8)); });
  const first = lines[0]!.values.slice(0, selected).find(v => v !== null);
  const change = first ? (best.recipientAmount / first - 1) * 100 : null;

  return (
    <>
      <div className={styles.lead}>
        <ProviderLogo slug={best.providerSlug} name={best.providerName} size={27} />
        <strong>{best.providerName}</strong>
        <b>{formatCurrencyMoney(best.recipientAmount, to)}</b>
        <label className={styles.calendar}>
          <CalendarDays size={18} />
          <select aria-label="Recorded date" value={selected} onChange={e => { setHover(null); setPinned(Number(e.target.value)); }}>
            {[...dates].reverse().map(i => <option key={i} value={i}>{dateLabel(days[i]!.date,true)}</option>)}
          </select>
        </label>
      </div>
      <div className={styles.subtitle}>
        {dateLabel(day.date)} · Best payout
        {change != null && <span data-negative={change < 0} title="Change since this provider’s first quote in the period">{change > 0 ? "+" : ""}{change.toFixed(2)}%</span>}
      </div>
      <div className={styles.graph}>
        <div className={styles.axis} aria-hidden>
          {ticks.map(tick => <span key={tick} style={{top: y(tick) + "%"}}>{currencySymbol(to)}{formatAxisTick(tick, high-low, max)}</span>)}
        </div>
        <div className={styles.plot} tabIndex={0} role="slider" aria-label="Recorded payout date" aria-valuemin={1} aria-valuemax={dates.length}
          aria-valuenow={dates.indexOf(selected)+1} aria-valuetext={dateLabel(day.date,true) + ", " + best.providerName + " " + formatCurrencyMoney(best.recipientAmount,to)}
          onKeyDown={onKey}
          onPointerMove={e => { if (e.pointerType === "mouse") setHover(inspect(e.clientX, e.currentTarget)); }}
          onPointerLeave={() => setHover(null)}
          onClick={e => { setHover(null); setPinned(inspect(e.clientX, e.currentTarget)); }}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            {ticks.map(t => <line key={t} x1={0} x2={100} y1={y(t)} y2={y(t)} stroke="#e5e2dc" />)}
            {segments(mid,x,y).map(d => <path key={d} d={d} stroke="#948f88" strokeDasharray="2 3" />)}
            {lines.map(line => <g key={line.quote.providerSlug} stroke={line.color} strokeWidth="1.8">
              {segments(line.values,x,y).map(d => <path key={d} d={d} />)}
            </g>)}
            <line x1={x(selected)} x2={x(selected)} y1="0" y2="100" stroke="#aaa69d" strokeDasharray="3 3" />
          </svg>
          {lines.map(line => line.values.map((v, i, all) => v !== null && (i === selected || (all[i-1] == null && all[i+1] == null)) &&
            <i key={line.quote.providerSlug + i} style={{top:y(v)+"%", left:x(i)+"%", background:line.color}}/>))}
          <div className={styles.dates}>{dateTicks.map(i => <span key={i}>{dateLabel(days[i]!.date)}</span>)}</div>
        </div>
        <ul className={styles.marks} aria-hidden>
          {marks.map(({quote,top,color}) => <li key={quote.providerSlug} data-series={quote.providerSlug} style={{top:top+"%",borderColor:color}} title={quote.providerName}>
            <ProviderLogo slug={quote.providerSlug} name={quote.providerName} size={18} />
          </li>)}
        </ul>
      </div>
      <div className={styles.list}>
        <header><span>Showing {quotes.length === 4 ? "top 4 providers" : quotes.length + (quotes.length === 1 ? " provider" : " providers")}</span><span>Recipient gets</span></header>
        {lines.map(({quote:q, color}) => (
          <details key={q.providerSlug}>
            <summary>
              <span className={styles.logo} style={{borderColor:color}}><ProviderLogo slug={q.providerSlug} name={q.providerName} size={18} /></span>
              <strong>{q.providerName}{q.basis === "market_estimate" && <small>Estimate</small>}</strong>
              <small>{q.fee != null ? formatCurrencyMoney(q.fee,q.feeCurrency ?? from) + " fee" : ""}</small>
              <b>{formatCurrencyMoney(q.recipientAmount,to)}</b>
            </summary>
            <div>
              {q.rate !== null && <span>1 {from} = {formatRate(q.rate)} {to}</span>}
              {day.midMarket !== null && <span>{q.recipientAmount === day.midMarket ? "At mid-market" : formatCurrencyMoney(Math.abs(q.recipientAmount-day.midMarket),to) + (q.recipientAmount > day.midMarket ? " above" : " below") + " mid-market"}</span>}
              {q.sourceUrl && /^https?:\/\//.test(q.sourceUrl) && <a href={q.sourceUrl} target="_blank" rel="noreferrer">Source ↗</a>}
            </div>
          </details>
        ))}
      </div>
      <footer className={styles.note}>
        {data.recordedDays} of {days.length} days recorded · {data.profile}
        {mid.some(v => v !== null) && <> · <a href={data.reference.sourceUrl} target="_blank" rel="noreferrer">Mid-market</a>{day.midMarketRate != null && " " + formatRate(day.midMarketRate)}</>}
      </footer>
    </>
  );
}
