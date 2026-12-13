import { readFile } from "node:fs/promises";
import path from "node:path";
import { notFound } from "next/navigation";
import { ImageResponse } from "next/og";
import { matchupDate } from "../../../components/price/matchup-view";
import { gatewayMatchup, parseMatchup } from "../../../lib/gateway-matchup";
import { SHARE_CARD_SIZE } from "../../../lib/share-card";

export const runtime = "nodejs";
export const alt = "Payment gateway comparison on Railor";
export const size = SHARE_CARD_SIZE;
export const contentType = "image/png";

// ImageResponse doesn't decode WebP or ICO. Keep small PNG copies of the gateway marks.
async function artwork(name: string) {
  const bytes = await readFile(path.join(process.cwd(), "public", "brand", name + ".png"));
  return "data:image/png;base64," + bytes.toString("base64");
}

export default async function Image({ params }: { params: Promise<{ pair: string }> }) {
  const pair = parseMatchup((await params).pair);
  if (!pair) notFound();
  const { names, example, card, checkedOn } = gatewayMatchup(...pair);
  const logo = await artwork("railor-logo-light");
  const marks = await Promise.all(pair.map(company => artwork("gateways/" + company.slug).catch(() => null)));
  const delivery = card.find(row => row.label === "Money arrives")!;
  const coverage = card.find(row => row.label === "Countries")!;
  const title = !example ? names.join(" vs ") : example.winner === null ? "Same published fee" :
    example.gap + " less with " + names[example.winner];

  return new ImageResponse(
    <div style={{ display:"flex", flexDirection:"column", width:"100%", height:"100%", backgroundImage:"linear-gradient(120deg,#181118,#410f22 64%,#a43b1c)", color:"#fffaf5", padding:"38px 52px" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", fontSize:26 }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- rendered into a PNG */}
        <img src={logo} alt="Railor" width={164} height={53}/>
        Payment gateways
      </div>
      <div style={{ display:"flex", fontSize:title.length > 32 ? 46 : 57, fontWeight:700, letterSpacing:-1.7, color:"#ffb18a", marginTop:22 }}>{title}</div>
      <div style={{ display:"flex", fontSize:28, marginTop:6 }}>{example ? example.where + "  ·  " + example.amount : "No directly comparable published fee"}</div>
      <div style={{ display:"flex", marginTop:28, borderRadius:24, background:"#fff9f3", color:"#251e21", height:273 }}>
        {pair.map((company,i) => {
          const fee = example?.fees[i];
          const currencies = coverage.chips![i]!.map(chip => chip.slice(-3)).join(" / ");
          const settlement = example?.settlement[i] ?? (i ? delivery.b : delivery.a);
          return <div key={company.slug} style={{ display:"flex", width:"50%", padding:"26px 38px", flexDirection:"column", borderLeft:i ? "2px solid #ded6ce" : "none" }}>
            <div style={{ display:"flex", alignItems:"center", fontSize:34, fontWeight:700 }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- rendered into a PNG */}
              {marks[i] && <img src={marks[i]!} alt="" width={46} height={46} style={{ marginRight:15 }}/>}
              {company.name}
            </div>
            <div style={{ display:"flex", fontSize:21, color:"#6d605b", marginTop:16 }}>{fee ? "Processing fee" : "Listed currencies"}</div>
            <div style={{ display:"flex", fontSize:fee ? 46 : 30, fontWeight:700, color:example?.winner === i ? "#087346" : "#251e21" }}>{fee ?? currencies}</div>
            <div style={{ display:"flex", fontSize:settlement.length > 40 ? 20 : 23, marginTop:12 }}>Settlement · {settlement}</div>
          </div>;
        })}
        <div style={{ position:"absolute", left:520, top:24, display:"flex", width:56, height:56, alignItems:"center", justifyContent:"center", background:"#fff", border:"2px solid #ebdcd3", borderRadius:28, fontSize:21, fontWeight:700 }}>VS</div>
      </div>
      <div style={{ display:"flex", marginTop:"auto", alignItems:"center", justifyContent:"space-between", fontSize:23 }}>
        <span>Published rates checked {matchupDate(checkedOn)}</span>
        <span style={{ fontSize:31, fontWeight:700 }}>railor.xyz</span>
      </div>
    </div>, size);
}
