"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { AgentProduct, AgentTheme } from "../../../lib/agent/brand";
import { MetabolicLogo } from "./metabolic-logo";
import { SundayLogo } from "./sunday-logo";
import styles from "./agent-identity.module.css";

export { SundayLogo };

/**
 * The assistant's face in the chat. While `live`, a slow conic ring turns
 * around the mark and a soft halo breathes, so the reply visibly "thinks".
 */
export function AgentLogo({
  product = "metabolic",
  size = 24,
  ultron = false,
  live = false,
  className = "",
}: {
  product?: AgentProduct;
  size?: number;
  ultron?: boolean;
  live?: boolean;
  className?: string;
}) {
  const tone = product === "sunday" ? "sunday" : ultron ? "ultron" : "metabolic";
  const mark = product === "sunday" ? <SundayLogo size={size} /> : <MetabolicLogo size={size} ultron={ultron} />;
  return (
    <span
      className={`${styles.avatar} ${className}`}
      data-tone={tone}
      data-live={live ? "true" : "false"}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {live && <span className={styles.avatarRing} />}
      {mark}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Whole-app backdrop: a slow river of light behind the workspace             */
/* -------------------------------------------------------------------------- */

const VIEW_W = 1440;
const VIEW_H = 900;

/** A wave that repeats every `period` units, drawn over two screen widths so a -50% shift loops seamlessly. */
function riverPath(baseY: number, amplitude: number, period: number, phase: number, drift: number) {
  const points: string[] = [];
  for (let x = 0; x <= VIEW_W * 2; x += 24) {
    const y =
      baseY +
      amplitude * Math.sin((2 * Math.PI * x) / period + phase) +
      drift * Math.sin((2 * Math.PI * x) / (period * 2) + phase * 1.7);
    points.push(`${x === 0 ? "M" : "L"}${x} ${y.toFixed(1)}`);
  }
  return points.join(" ");
}

interface RiverSpec { y: number; amp: number; period: number; phase: number; drift: number; width: number; color: number; speed: number }

const RIVERS: RiverSpec[] = [
  { y: 250, amp: 70, period: 720, phase: 0, drift: 26, width: 150, color: 0, speed: 46 },
  { y: 470, amp: 90, period: 1440, phase: 1.4, drift: 34, width: 210, color: 1, speed: 64 },
  { y: 640, amp: 60, period: 480, phase: 2.6, drift: 20, width: 120, color: 2, speed: 38 },
  { y: 790, amp: 80, period: 720, phase: 4.1, drift: 30, width: 170, color: 0, speed: 56 },
];

const PALETTES: Record<AgentTheme, string[]> = {
  metabolic: ["#38bdf8", "#60a5fa", "#2563eb", "#dbeafe"],
  ultron: ["#ff1f3a", "#ff5a6a", "#d0001f", "#ffc2c9"],
  sunday: ["#a855f7", "#c084fc", "#7c3aed", "#ede9fe"],
};

/**
 * Fixed behind everything (z-index -1) while a theme is on. Only transforms
 * animate, so the browser moves pre-painted layers instead of repainting, and
 * reduced-motion users get a still river. Rendered into <body>: the page
 * wrapper animates a transform, which would otherwise pin a fixed layer to it.
 */
export function AgentRiver({ theme }: { theme: AgentTheme }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const palette = PALETTES[theme];
  const layers = useMemo(
    () =>
      RIVERS.map((river) => ({
        ...river,
        d: riverPath(river.y, river.amp, river.period, river.phase, river.drift),
        stroke: palette[river.color] ?? palette[0]!,
      })),
    [palette],
  );
  if (!mounted) return null;
  return createPortal(
    <div className={styles.river} data-theme={theme} aria-hidden="true">
      <div className={styles.riverBase} />
      <div className={styles.riverGlow} />
      {layers.map((layer, index) => (
        <div
          key={index}
          className={styles.riverLayer}
          style={{ animationDuration: `${layer.speed}s`, animationDelay: `${-index * 7}s` }}
        >
          <svg viewBox={`0 0 ${VIEW_W * 2} ${VIEW_H}`} preserveAspectRatio="none" className={styles.riverSvg}>
            {/* Soft glow made of wide, faint strokes: no blur filter, so nothing repaints per frame. */}
            <path d={layer.d} stroke={layer.stroke} strokeWidth={layer.width * 1.9} strokeOpacity={0.07} fill="none" strokeLinecap="round" />
            <path d={layer.d} stroke={layer.stroke} strokeWidth={layer.width} strokeOpacity={0.13} fill="none" strokeLinecap="round" />
            <path d={layer.d} stroke={layer.stroke} strokeWidth={layer.width * 0.38} strokeOpacity={0.22} fill="none" strokeLinecap="round" />
            <path d={layer.d} stroke={palette[3]} strokeWidth={1.4} strokeOpacity={0.55} fill="none" />
          </svg>
        </div>
      ))}
      <div className={styles.riverGrain} />
    </div>,
    document.body,
  );
}

/**
 * Paints the whole app (sidebar, top bar, page) in a chat's theme while that
 * chat is open, and takes it off when the chat closes or the theme changes.
 */
export function useAgentTheme(theme: AgentTheme | null) {
  useEffect(() => {
    const root = document.documentElement;
    if (!theme) {
      delete root.dataset.agentTheme;
      return;
    }
    root.dataset.agentTheme = theme;
    return () => {
      if (root.dataset.agentTheme === theme) delete root.dataset.agentTheme;
    };
  }, [theme]);
}
