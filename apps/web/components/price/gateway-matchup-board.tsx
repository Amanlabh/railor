"use client";

import { useState } from "react";
import { ArrowLeftRight, Share2 } from "lucide-react";
import { GATEWAY_COMPANIES, gatewayCompany, gatewayMatchup, matchupPath, POPULAR_MATCHUPS } from "../../lib/gateway-matchup";
import { matchupDate } from "./matchup-view";
import { ComparisonRow, ComparisonSummary } from "../app/comparison-layout";
import { CompareTypeTabs } from "../app/compare-type-tabs";
import { ProviderLogo } from "../app/provider-logo";
import s from "../app/provider-workspace.module.css";
import { SharePanel } from "../share/share-panel";
import styles from "./gateway-matchup-board.module.css";

/** Pick any two gateways, see how they differ, send it to someone. */
export function GatewayMatchupBoard({ initial }: { initial: [string, string] }) {
  const [pair, setPair] = useState<[string, string]>(initial);
  const [sharing, setSharing] = useState<"top" | "bottom" | null>(null);
  const a = gatewayCompany(pair[0]);
  const b = gatewayCompany(pair[1]);


  function choose(next: [string, string]) {
    setPair(next);
    setSharing(null);
    window.history.replaceState(null, "", `/app/compare?type=gateways&a=${next[0]}&b=${next[1]}`);
  }

  const picker = (index: 0 | 1, label: string) => (
    <label className={styles.picker}>
      <span>{label}</span>
      <select value={pair[index]} onChange={(event) => choose(index === 0 ? [event.target.value, pair[1]] : [pair[0], event.target.value])}>
        {GATEWAY_COMPANIES.filter((company) => company.slug !== pair[index === 0 ? 1 : 0]).map((company) => (
          <option key={company.slug} value={company.slug}>{company.name}</option>
        ))}
      </select>
    </label>
  );

  if (!a || !b || a === b) return null;
  const matchup = gatewayMatchup(a,b);
  const { example } = matchup;
  const sources = [...new Set([...a.entries, ...b.entries].flatMap(entry => entry.sources))];
  const share = (at: "top" | "bottom") => <button className={s.share} aria-expanded={sharing === at} onClick={() => setSharing(sharing === at ? null : at)}><Share2 size={16}/> Share<span> comparison</span></button>;
  const panel = <SharePanel key={pair.join("-")} path={matchupPath(a.slug,b.slug)} title={a.name + " vs " + b.name}/>;
  return (
    <section className={s.page} aria-label="Compare payment gateways">
      <header className={s.title}><h1>Compare providers</h1>{share("top")}</header>
      {sharing === "top" && panel}
      <CompareTypeTabs type="gateways" />
      <div className={styles.setup}>
        <div className={styles.pickers}>
          {picker(0, "First gateway")}
          <button type="button" aria-label="Swap gateways" onClick={() => choose([pair[1], pair[0]])}><ArrowLeftRight size={16} aria-hidden /></button>
          {picker(1, "Second gateway")}
        </div>
        <div className={styles.popular} aria-label="Popular matchups">
          {POPULAR_MATCHUPS.map(([first, second]) => (
            <button key={`${first}-${second}`} type="button" aria-pressed={first === pair[0] && second === pair[1]} onClick={() => choose([first, second])}>
              {gatewayCompany(first)?.name} vs {gatewayCompany(second)?.name}
            </button>
          ))}
        </div>
      </div>

      <div className={s.grid}>
        <ComparisonSummary
          context={example ? example.where + " · " + example.amount : "Payment gateways"}
          headline={!example ? "Gateway coverage" : example.winner === null ? "Same published fee" :
            <><em>{example.gap}</em> less with {matchup.names[example.winner]}</>}
          detail={example ? "Published fees for this payment method." : matchup.verdict}
          cards={[a,b].map((company,i) => ({
            name: <><ProviderLogo slug={company.slug} name={company.name} size={26}/>{company.name}</>,
            label: example ? "Processing fee" : "Markets",
            value: example ? example.fees[i]! : company.entries.map(entry => matchup.sections.find(sec => sec.market === entry.market)?.title).join(", "),
            note: example?.settlement[i],
            winner: example?.winner === i,
          }))}/>
        {matchup.sections.map(section => {
          const rows = section.rows.map(row => <ComparisonRow key={row.label} label={row.label} values={[row.a,row.b]} best={row.better === "a" ? 0 : row.better === "b" ? 1 : undefined}/>);
          const split = section.kycStart;
          return <section key={section.market} className={styles.market}>
            <h3>{section.title}</h3>
            {rows.slice(0,split)}
            <details><summary>KYC &amp; approval</summary>{rows.slice(split)}</details>
          </section>;
        })}
        <div className={styles.sources}>Published rates checked {matchupDate(matchup.checkedOn)}. Contract pricing may vary.
          {sources.map(url => <a key={url} href={url} target="_blank" rel="noreferrer">{new URL(url).hostname} ↗</a>)}
        </div>
      </div>
      <div className={s.bottom}>{share("bottom")}</div>
      {sharing === "bottom" && panel}
    </section>
  );
}
