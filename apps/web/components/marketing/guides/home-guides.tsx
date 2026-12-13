import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { GUIDES, guideBySlug, guideHref } from "../../../lib/guides/catalog";
import home from "../home/home.module.css";
import s from "./home-guides.module.css";

const picks = [
  ["how-to-send-money-abroad", "plane", "Getting started", "How to send money abroad, step by step"],
  ["real-cost-of-sending-money", "fees", "Fees & FX", "The real cost of sending money"],
  ["best-money-transfer-services", "ranking", "Best rates", "Money transfer services, ranked live"],
  ["usd-to-inr", "fx", "Exchange rates", "Compare USD to INR payouts"],
] as const;

export function GuidesSection() {
  return (
    <section className={home.section} aria-labelledby="guides-title">
      <div className={home.container}>
        <div className={s.header}>
          <div>
            <div className={s.brand}><span><img src="/brand/railor-r.png" width={15} height={20} alt="" loading="lazy" /></span>
              Railor <b>Guides</b>
            </div>
            <h2 id="guides-title">Know what it costs before you send.</h2>
          </div>
          <Link className={s.all} href="/guides">All {GUIDES.length} guides <ArrowUpRight size={18} aria-hidden /></Link>
        </div>
        <div className={s.features}>
          {picks.map(([slug, art, topic, title], index) => {
            const guide = guideBySlug(slug);
            if (!guide) return null;
            return <Link key={slug} href={guideHref(slug)} className={index ? s.row : s.feature} prefetch={false}>
              <span className={s.art}>
                <img src={`/images/guides/home-${art}.webp`} alt="" loading="lazy" decoding="async" width={index ? 580 : 832} height={index ? 324 : 466} />
              </span>
              <div>
                <p className={s.meta}><strong>{topic}</strong> · {guide.minutes} min read</p>
                <h3>{title} <ArrowUpRight aria-hidden /></h3>
                {!index && <p className={s.summary}>Choose a provider, compare the payout and track your transfer.</p>}
              </div>
            </Link>;
          })}
        </div>
      </div>
    </section>
  );
}
