import React from "react";
import { AbsoluteFill, interpolate, Sequence, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Words, useFadeUp } from "../components/Words";
import { C, mono, plex } from "../theme";

const Strike: React.FC<{ text: string; start: number; strikeAt: number }> = ({ text, start, strikeAt }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - strikeAt, fps, config: { damping: 200 }, durationInFrames: 26 });
  const dim = interpolate(s, [0, 1], [1, 0.55]);
  return (
    <div style={{ position: "relative", display: "inline-block", opacity: dim }}>
      <Words text={text} start={start} size={84} weight={500} stagger={3} />
      <div style={{ position: "absolute", left: 0, top: "52%", height: 5, width: `${s * 100}%`, background: C.def, borderRadius: 3 }} />
    </div>
  );
};

// 9-21 sn: problem, kinetik tipografi.
export const Problem: React.FC = () => {
  const frame = useCurrentFrame();
  const label1 = useFadeUp(10, 200);
  const label2 = useFadeUp(230, 470);
  const label3 = useFadeUp(492);
  const fadeOut2 = interpolate(frame, [470, 492], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily: plex, padding: "0 220px", justifyContent: "center" }}>
      <Sequence durationInFrames={225} layout="none">
        <div style={{ position: "absolute", left: 220, top: 380 }}>
          <div style={{ ...label1, fontFamily: mono, fontSize: 22, color: C.text3, marginBottom: 30 }}>Bugün</div>
          <Words text="Bizde küçük para" start={18} out={196} size={104} />
          <Words text="hâlâ tanıdığa güvenle çıkar." start={34} out={200} size={104} color={C.text2} />
        </div>
      </Sequence>
      <Sequence from={225} durationInFrames={270} layout="none">
        <div style={{ position: "absolute", left: 220, top: 300, opacity: fadeOut2 }}>
          <div style={{ ...label2, fontFamily: mono, fontSize: 22, color: C.text3, marginBottom: 30 }}>Ama</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 18, alignItems: "flex-start" }}>
            <Strike text="Senet yok." start={10} strikeAt={120} />
            <Strike text="Sicil yok." start={40} strikeAt={140} />
            <Strike text="Düzgün ödeyenin kazancı yok." start={70} strikeAt={160} />
          </div>
        </div>
      </Sequence>
      <Sequence from={492} layout="none">
        <div style={{ position: "absolute", left: 220, top: 380 }}>
          <div style={{ ...label3, fontFamily: mono, fontSize: 22, color: C.accent, marginBottom: 30 }}>Kefalet.sol</div>
          <Words text="Kefalet bunu" start={8} size={120} />
          <Words text="kontrata taşıyor." start={22} size={120} highlight={{ kontrata: C.accent }} />
        </div>
      </Sequence>
    </AbsoluteFill>
  );
};
