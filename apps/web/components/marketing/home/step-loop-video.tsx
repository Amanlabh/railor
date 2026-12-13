"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./home.module.css";

/**
 * Seamless looping Remotion step clip for "How it works".
 * Paints the sharp poster frame immediately, plays smoothly when scrolled into
 * view, pauses off-screen, and keeps the crisp still frame for reduced motion
 * or Save-Data preferences.
 */
export function StepLoopVideo({
  videoSrc,
  posterSrc,
}: {
  videoSrc: string;
  posterSrc: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const element = videoRef.current;
    if (!element) return;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || saveData) return;

    // An autoplay attribute can download the entire clip even with preload="none".
    // Keep the URL off the video until this particular step is visible.
    let visible = false;
    const sync = () => {
      if (!visible || document.hidden) {
        element.pause();
        return;
      }
      if (element.getAttribute("src") !== videoSrc) element.src = videoSrc;
      void element.play().catch(() => undefined);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = (entry?.intersectionRatio ?? 0) >= 0.15;
      sync();
    }, { threshold: [0, 0.15] });
    observer.observe(element);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      element.pause();
    };
  }, [videoSrc]);

  return (
    <div className={styles.stepStage} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- static poster frame for looping step video */}
      <img
        className={styles.stepPoster}
        src={posterSrc}
        alt="Step-by-step international transfer comparison preview"
        width={960}
        height={720}
        loading="lazy"
        decoding="async"
      />
      <video
        ref={videoRef}
        className={styles.stepVideo}
        data-playing={playing || undefined}
        muted
        loop
        playsInline
        preload="none"
        onPlaying={() => setPlaying(true)}
      />
    </div>
  );
}
