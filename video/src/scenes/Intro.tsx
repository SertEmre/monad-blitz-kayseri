import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Rings } from "../components/Rings";
import { Words, useFadeUp } from "../components/Words";
import { C, mono } from "../theme";

// 0-9 sn: iki halka kenetlenir (kefalet bağı), sonra ad ve slogan.
export const Intro: React.FC = () => {
  const { width, height } = useVideoConfig();
  const tag = useFadeUp(200);
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <ThreeCanvas width={width} height={height} camera={{ fov: 32, position: [0, 0, 8] }} gl={{ antialias: true }}>
        <Rings lockAt={170} yShift={0.85} size={0.8} />
      </ThreeCanvas>
      <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 150 }}>
        <div style={{ ...tag, fontFamily: mono, fontSize: 22, color: C.text3, letterSpacing: "0.02em", marginBottom: 26 }}>Monad Testnet üzerinde</div>
        <Words text="Kefalet" start={180} size={148} weight={500} tracking="-0.045em" />
        <div style={{ height: 26 }} />
        <Words text="Senet yok, noter yok. Kefilin var." start={268} stagger={5} size={46} weight={400} color={C.text2} tracking="-0.02em" highlight={{ Kefilin: C.text, "var.": C.text }} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
