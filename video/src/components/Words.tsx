import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C, plex } from "../theme";

type Props = {
  text: string;
  start?: number; // giriş karesi
  out?: number; // çıkış karesi (yoksa kalır)
  stagger?: number;
  size: number;
  weight?: number;
  color?: string;
  font?: string;
  tracking?: string;
  highlight?: Record<string, string>; // kelime -> renk
  style?: React.CSSProperties;
};

// Kelime kelime maskeli giriş: her kelime kendi kutusunun altından yükselir, hafif bulanıklıktan netleşir.
export const Words: React.FC<Props> = ({ text, start = 0, out, stagger = 4, size, weight = 500, color = C.text, font = plex, tracking = "-0.03em", highlight = {}, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.split(" ");
  return (
    <div style={{ fontFamily: font, fontSize: size, fontWeight: weight, letterSpacing: tracking, lineHeight: 1.08, color, display: "flex", flexWrap: "wrap", columnGap: size * 0.26, ...style }}>
      {words.map((w, i) => {
        const p = spring({ frame: frame - start - i * stagger, fps, config: { damping: 200 }, durationInFrames: 40 });
        const q = out === undefined ? 0 : interpolate(frame - out - i * (stagger * 0.6), [0, 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });
        const y = (1 - p) * 105 - q * 105;
        const blur = (1 - p) * 8 + q * 6;
        return (
          <span key={i} style={{ display: "inline-block", overflow: "hidden", paddingBottom: size * 0.14, marginBottom: -size * 0.14 }}>
            <span style={{ display: "inline-block", transform: `translateY(${y}%)`, filter: `blur(${blur}px)`, opacity: Math.min(p, 1 - q), color: highlight[w] ?? color }}>{w}</span>
          </span>
        );
      })}
    </div>
  );
};

// Basit giriş/çıkış: opaklık + y kayması (etiketler, küçük metin).
export const useFadeUp = (start: number, out?: number, dist = 18) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - start, fps, config: { damping: 200 }, durationInFrames: 36 });
  const q = out === undefined ? 0 : interpolate(frame, [out, out + 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return { opacity: p * (1 - q), transform: `translateY(${(1 - p) * dist - q * dist * 0.6}px)` } as React.CSSProperties;
};
