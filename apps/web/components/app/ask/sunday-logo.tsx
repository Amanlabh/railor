"use client";

import { useId } from "react";

/**
 * Sunday's mark: a violet sun rising over a horizon, in the same porcelain
 * capsule as Metabolic's mark so the two read as one family.
 */
export function SundayLogo({ size = 32, className = "" }: { size?: number; className?: string }) {
  const uid = useId().replace(/:/g, "");
  const sunId = `sunday-sun-${uid}`;
  const glowId = `sunday-glow-${uid}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
      style={{ display: "inline-block", flexShrink: 0, filter: "drop-shadow(0 2px 8px rgba(124, 58, 237, 0.28))" }}
    >
      <defs>
        <linearGradient id={sunId} x1="10" y1="27" x2="30" y2="11" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4c1d95" />
          <stop offset="55%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#c084fc" />
        </linearGradient>
        <radialGradient id={glowId} cx="50%" cy="62%" r="50%">
          <stop offset="0%" stopColor="rgba(168, 85, 247, 0.26)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </radialGradient>
      </defs>
      <rect x="1.5" y="1.5" width="37" height="37" rx="11" fill="#faf5ff" stroke="rgba(124, 58, 237, 0.36)" strokeWidth="1.25" />
      <circle cx="20" cy="24" r="14" fill={`url(#${glowId})`} />
      {/* Rays */}
      <g stroke="#a855f7" strokeWidth="1.7" strokeLinecap="round" opacity="0.9">
        <path d="M20 7.6v3.2" />
        <path d="M10.9 11.4l2.2 2.3" />
        <path d="M29.1 11.4l-2.2 2.3" />
        <path d="M7.4 20.2h3.1" />
        <path d="M29.5 20.2h3.1" />
      </g>
      {/* Rising sun */}
      <path d="M11.6 26.2a8.4 8.4 0 0 1 16.8 0" stroke={`url(#${sunId})`} strokeWidth="3" strokeLinecap="round" />
      <path d="M15.6 26.2a4.4 4.4 0 0 1 8.8 0" fill="#7c3aed" opacity="0.9" />
      {/* Horizon */}
      <path d="M8.6 30.2h22.8" stroke="#4c1d95" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="31.4" cy="30.2" r="1.5" fill="#a855f7" />
    </svg>
  );
}
