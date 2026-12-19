import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Rings } from "../components/Rings";
import { Words, useFadeUp } from "../components/Words";
import { C, mono } from "../theme";

// 0-9 sn: iki halka kenetlenir (kefalet bağı), sonra ad ve slogan.
export const Intro: React.FC = () => {
  const { width, height } = useVideoConfig();
  const frame = useCurrentFrame();
  const tag = useFadeUp(150);
  // sahne sonu: kameraya doğru itme (zoom-through), sonraki sahneye geçişi taşır
  const push = interpolate(frame, [480, 540], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });
  return (
    <AbsoluteFill style={{ background: C.bg, transform: `scale(${1 + push * 0.5})`, filter: `blur(${push * 10}px)` }}>
      <ThreeCanvas width={width} height={height} camera={{ fov: 32, position: [0, 0, 8] }} gl={{ antialias: true }}>
        <Rings lockAt={170} yShift={0.85} size={0.8} />
      </ThreeCanvas>
      <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 150 }}>
        <div style={{ ...tag, fontFamily: mono, fontSize: 30, color: C.text, letterSpacing: "0.01em", marginBottom: 30, padding: "10px 22px", borderRadius: 999, border: `1px solid ${C.lineStrong}`, background: C.raised, display: "flex", alignItems: "center", gap: 14 }}>
          <span style={{ width: 10, height: 10, borderRadius: 5, background: C.paid }} />Monad Testnet üzerinde
        </div>
        <Words text="Kefalet" start={180} size={148} weight={500} tracking="-0.045em" />
        <div style={{ height: 26 }} />
        <Words text="Senet yok, noter yok. Kefilin var." start={268} stagger={5} size={46} weight={400} color={C.text2} tracking="-0.02em" highlight={{ Kefilin: C.text, "var.": C.text }} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
