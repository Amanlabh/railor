"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, Download, Share2, X } from "lucide-react";
import type { PriceRow } from "@railor/core";
import { comparisonGap, priceLabel, type QuoteInput } from "../../lib/provider-quote";
import { formatCurrencyMoney } from "../../lib/format-provider-facts";
import { formatFeeAmountCell } from "../../lib/compare-presets";
import s from "./provider-workspace.module.css";

type Snapshot = { input: QuoteInput; rows: PriceRow[]; checkedAt: string };

// Render only the quote fields shown in the preview. Never capture the workspace or user details.
async function drawCard(canvas: HTMLCanvasElement, { input, rows, checkedAt }: Snapshot) {
  const logo = new Image();
  logo.src = "/brand/railor-r.png";
  await Promise.all([logo.decode().catch(() => null), document.fonts.ready]);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Image export unavailable");
  const { from, to, amount, profile } = input;
  const gap = comparisonGap(rows, to);
  const bg = ctx.createLinearGradient(0, 0, 1200, 800);
  bg.addColorStop(0, "#161218");
  bg.addColorStop(.62, "#380c20");
  bg.addColorStop(1, "#a5351b");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1200, 800);
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 36; i++) {
    ctx.strokeStyle = "rgba(255,153,98,.24)";
    ctx.beginPath();
    ctx.moveTo(540 + i * 12, -15);
    ctx.bezierCurveTo(850, 100 + i * 4, 905 + i * 6, 370 - i * 10, 1210, 200 + i * 4);
    ctx.stroke();
  }
  const text = (label: string, x: number, y: number, size: number, color = "#fff9ef", weight = 500, max = 1060) => {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px "Inter Variable", Arial, sans-serif`;
    ctx.fillText(label, x, y, max);
  };
  if (logo.naturalWidth) ctx.drawImage(logo, 65, 53, 41, 51);
  text("Railor", logo.naturalWidth ? 119 : 64, 96, 48, undefined, 700);
  text(`${formatCurrencyMoney(Number(amount), from)} ${from}  →  ${to}    /    ${profile === "business" ? "Business" : "Personal"}`, 64, 178, 32);
  const winner = gap?.winner == null ? null : rows[gap.winner];
  text(winner ? "+" + gap!.amount : gap ? "Same payout" : "Payout estimates", 60, 299, 100, "#ffb48a", 700);
  text(winner ? `Higher estimated payout with ${winner.providerName}` : rows.map(row => row.providerName).join("  vs  "), 64, 357, 34);
  ctx.fillStyle = "#fffaf3";
  ctx.beginPath();
  ctx.roundRect(60, 405, 1080, 255, 24);
  ctx.fill();
  ctx.fillStyle = "#ded3cc";
  ctx.fillRect(600, 443, 2, 178);
  rows.forEach((row, i) => {
    const x = 99 + i * 540;
    text(row.providerName, x, 468, 33, "#221a1e", 650, 454);
    text(formatCurrencyMoney(row.recipientAmount!, to), x, 537, 57, gap?.winner === i ? "#087346" : "#221a1e", 700, 454);
    text(row.feeAmount == null ? "Confirm fees" : "Fee  " + formatFeeAmountCell(row, from), x, 586, 28, "#403736", 500, 454);
    text(priceLabel(row), x, 624, 24, "#716862", 500, 454);
  });
  text(new Date(checkedAt).toISOString().slice(0,16).replace("T"," ") + " UTC   ·   Estimates may change", 64, 742, 24, "#ffe1d5", 450, 805);
  text("railor.xyz", 971, 742, 32, undefined, 660);
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(), "image/png"));
}

export function ComparisonShare({ input, rows, checkedAt, close }: Snapshot & { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [file, setFile] = useState<File>();
  const [message, setMessage] = useState("");
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    let active = true;
    drawCard(canvas.current!, { input, rows, checkedAt }).then(blob => {
      if (active) setFile(new File([blob], `railor-${input.from}-${input.to}.png`, { type: "image/png" }));
    }).catch(() => { if (active) setMessage("Could not create the card. Close and try again."); });
    return () => { active = false; el.close(); };
  }, [checkedAt, input, rows]);

  function download() {
    if (!file) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  async function copy() {
    if (!file) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": file })]);
      setMessage("Image copied.");
    } catch { setMessage("Copy unavailable. Download the PNG instead."); }
  }
  async function send() {
    if (!file) return;
    try { await navigator.share({ title: "Railor comparison", files: [file] }); }
    catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) setMessage("Sharing unavailable. Download the PNG instead.");
    }
  }
  return <dialog ref={dialog} aria-labelledby="share-title" className={s.dialog} onCancel={close}
    onClick={e => { if (e.target === e.currentTarget) close(); }}>
    <div>
      <header><h2 id="share-title">Share comparison</h2><button aria-label="Close" onClick={close}><X size={20} /></button></header>
      <canvas width={1200} height={800} ref={canvas} aria-label={rows.map(r => r.providerName + " " + formatCurrencyMoney(r.recipientAmount!, input.to)).join(" vs ")} />
      <footer>
        <button onClick={download} disabled={!file}><Download size={16} /> Download PNG</button>
        {typeof ClipboardItem !== "undefined" && <button onClick={copy} disabled={!file}><Copy size={16} /> Copy image</button>}
        {file && navigator.canShare?.({ files: [file] }) && <button onClick={send}><Share2 size={16} /> Share</button>}
      </footer>
      {message && <p role="status">{message}</p>}
    </div>
  </dialog>;
}
