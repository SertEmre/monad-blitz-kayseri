import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Rings } from "../components/Rings";
import { Words, useFadeUp } from "../components/Words";
import { CHAIN, CONTRACT, REPO } from "../config";
import { C, mono } from "../theme";

// 82-90 sn: kapanış. Kontrat adresi (teslim kuralı) ve repo.
export const Outro: React.FC = () => {
  const { width, height } = useVideoConfig();
  const a = useFadeUp(80);
  const b = useFadeUp(110);
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <ThreeCanvas width={width} height={height} camera={{ fov: 32, position: [0, 0, 9] }} gl={{ antialias: true }}>
        <Rings mode="outro" yShift={0.95} size={0.72} />
      </ThreeCanvas>
      <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 110 }}>
        <Words text="Kefalet" start={10} size={120} tracking="-0.045em" />
        <div style={{ height: 18 }} />
        <Words text="Tanıdığın kefil olur, senedi kontrat tutar." start={34} stagger={4} size={40} weight={400} color={C.text2} tracking="-0.02em" />
        <div style={{ ...a, marginTop: 54, display: "flex", alignItems: "center", gap: 18, padding: "16px 26px", border: `1px solid ${C.lineStrong}`, borderRadius: 14, background: C.surface }}>
          <span style={{ fontFamily: mono, fontSize: 20, color: C.text3 }}>{CHAIN}</span>
          <span style={{ width: 1, height: 22, background: C.lineStrong }} />
          <span style={{ fontFamily: mono, fontSize: 24, color: C.text, letterSpacing: "-0.01em" }}>{CONTRACT}</span>
        </div>
        <div style={{ ...b, marginTop: 18, fontFamily: mono, fontSize: 22, color: C.text2 }}>{REPO}</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
