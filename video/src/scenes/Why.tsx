import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Words, useFadeUp } from "../components/Words";
import { RECEIPT_MEASURED, RECEIPT_MS } from "../config";
import { C, mono, plex } from "../theme";

const Fact: React.FC<{ big: string; small: string; start: number; count?: number }> = ({ big, small, start, count }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = useFadeUp(start, undefined, 26);
  const pop = spring({ frame: frame - start, fps, config: { damping: 9, stiffness: 160 } });
  const n = count === undefined ? null : Math.round(interpolate(frame, [start, start + 40], [0, count], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) }));
  big = n === null ? big : big.replace(String(count), String(n));
  return (
    <div style={{ ...s, flex: 1, borderTop: `1px solid ${C.lineStrong}`, paddingTop: 22 }}>
      <div style={{ transform: `scale(${0.6 + pop * 0.4})`, transformOrigin: "0% 100%", fontFamily: plex, fontSize: 58, fontWeight: 500, color: C.text, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums" }}>{big}</div>
      <div style={{ fontFamily: plex, fontSize: 24, color: C.text2, marginTop: 8, lineHeight: 1.35 }}>{small}</div>
    </div>
  );
};

// 70-82 sn: neden Monad. ms sayacı sayarak gelir, 1 sn cetveli dolar.
export const Why: React.FC = () => {
  const frame = useCurrentFrame();
  const c = interpolate(frame, [40, 100], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const ms = Math.round(c * RECEIPT_MS);
  const label = useFadeUp(10);
  const note = useFadeUp(110);
  const ruler = useFadeUp(30);
  const limit = useFadeUp(560);
  const W = 1480;
  const { fps } = useVideoConfig();
  const bump = spring({ frame: frame - 100, fps, config: { damping: 8, stiffness: 220 } });
  const beat = frame >= 100 ? 1 + Math.sin(Math.min(bump, 1) * Math.PI) * 0.09 : 1;
  const x = (RECEIPT_MS / 1000) * W * c;
  // tek parıltı: sayı oturunca bir kez geçer
  const sh = interpolate(frame, [104, 150], [-30, 130], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: C.bg, padding: "120px 220px", fontFamily: plex }}>
      <div style={{ ...label, fontFamily: mono, fontSize: 22, color: C.text3 }}>Neden Monad</div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 64, marginTop: 10 }}>
        <div style={{ position: "relative", transform: `scale(${beat})`, transformOrigin: "0% 100%", fontFamily: mono, fontWeight: 500, fontSize: 250, letterSpacing: "-0.06em", lineHeight: 0.9, fontVariantNumeric: "tabular-nums", color: C.accent,
          backgroundImage: `linear-gradient(100deg, ${C.accent} ${sh - 12}%, #e6f2ff ${sh}%, ${C.accent} ${sh + 12}%)`, WebkitBackgroundClip: "text", backgroundClip: "text", WebkitTextFillColor: "transparent" }}>
          {ms}
        </div>
        <div style={{ paddingBottom: 26 }}>
          <div style={{ fontFamily: mono, fontSize: 64, color: C.text2 }}>ms</div>
        </div>
        <div style={{ ...note, paddingBottom: 34, maxWidth: 640 }}>
          <Words text="Gönderimden makbuza. Her işlem tek tx, sonuç ekranda." start={110} size={40} weight={400} color={C.text2} stagger={3} />
          {!RECEIPT_MEASURED && <div style={{ fontFamily: mono, fontSize: 18, color: C.text3, marginTop: 14 }}>arayüz önizleme değeri · çekim günü ölçümüyle güncellenecek</div>}
        </div>
      </div>
      <div style={{ ...ruler, position: "relative", width: W, height: 70, marginTop: 50 }}>
        <div style={{ position: "absolute", top: 20, left: 0, width: W, height: 2, background: C.lineStrong }} />
        {Array.from({ length: 11 }).map((_, i) => (
          <div key={i} style={{ position: "absolute", left: (i / 10) * W - 1, top: i % 5 === 0 ? 6 : 12, width: 2, height: i % 5 === 0 ? 30 : 18, background: i % 5 === 0 ? C.text3 : C.lineStrong }} />
        ))}
        <div style={{ position: "absolute", top: 18, left: 0, width: x, height: 6, borderRadius: 3, background: C.accent }} />
        <div style={{ position: "absolute", top: 0, left: x - 2, width: 4, height: 44, borderRadius: 2, background: C.accent }} />
        {[["0", 0], ["500 ms", 0.5], ["1 sn", 1]].map(([t, f]) => (
          <div key={t as string} style={{ position: "absolute", top: 46, left: (f as number) * W, transform: f === 1 ? "translateX(-100%)" : f === 0.5 ? "translateX(-50%)" : undefined, fontFamily: mono, fontSize: 20, color: C.text3, whiteSpace: "nowrap" }}>{t}</div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 56, marginTop: 84 }}>
        <Fact start={260} count={15} big="%15" small="teminat kontratta kilitli, kefili korur" />
        <Fact start={290} big="%10 → %2" small="her düzgün kredide borçlunun primi düşer" />
        <Fact start={320} big="Kalıcı" small="temerrüt sicili herkese açık, silinemez" />
      </div>
      <div style={{ ...limit, position: "absolute", left: 220, bottom: 80, fontFamily: plex, fontSize: 24, color: C.text3 }}>
        Sınır: borçlu kaçarsa kefil anaparanın çoğunu kaybedebilir. Bu bir testnet prototipi.
      </div>
    </AbsoluteFill>
  );
};
