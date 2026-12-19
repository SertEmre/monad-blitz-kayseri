import React from "react";
import { C } from "../theme";

// Büyük, yumuşatılmış macOS tarzı ok imleç (SVG); beyaz gövde, koyu kontur, yumuşak gölge.
export const CursorArrow: React.FC<{ size?: number }> = ({ size = 34 }) => (
  <svg width={size} height={size * 1.25} viewBox="0 0 28 35" style={{ filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.45)) drop-shadow(0 1px 2px rgba(0,0,0,0.5))", overflow: "visible" }}>
    <path d="M2 1.8 L2 27.5 Q2 29 3.2 28.1 L9.3 22.6 L13.6 32.4 Q14.1 33.5 15.2 33.1 L18.6 31.6 Q19.6 31.1 19.2 30.1 L15 20.6 L23.4 20.4 Q24.9 20.3 23.8 19.2 L3.6 0.9 Q2 -0.4 2 1.8 Z"
      fill="#ffffff" stroke="#0f1113" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
);

export const Ripple: React.FC<{ t: number }> = ({ t }) => {
  // t: 0..1
  const r = 10 + t * 46;
  return (
    <div style={{ position: "absolute", left: -r, top: -r, width: r * 2, height: r * 2, borderRadius: "50%", border: `3px solid ${C.accent}`, opacity: (1 - t) * 0.85, boxSizing: "border-box" }} />
  );
};
