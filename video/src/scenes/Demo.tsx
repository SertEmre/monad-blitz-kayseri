import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Words, useFadeUp } from "../components/Words";
import { CursorArrow, Ripple } from "../demo/Cursor";
import { BEATS, CAMS, CHAPTERS, WAYS, shot, type Cam } from "../demo/plan";
import { UI_IS_PREVIEW } from "../config";
import { C, mono } from "../theme";

const VW = 1440, VH = 900; // ekran görüntüsü (CSS px)
const WX = 240, WY = 52; // pencerenin kare içindeki yeri
const clampN = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);
const CAM_EASE = Easing.bezier(0.65, 0, 0.35, 1); // Screen Studio benzeri yumuşak gir-çık
const CUR_EASE = Easing.bezier(0.22, 1, 0.36, 1); // imleç: hızlı çıkış, yumuşak varış

function camAt(f: number): Cam {
  let i = 0;
  while (i + 1 < CAMS.length && CAMS[i + 1].at <= f) i++;
  let v = CAMS[i];
  if (i > 0) {
    const a = CAMS[i - 1], b = CAMS[i];
    const t = interpolate(f, [b.at, b.at + (b.dur ?? 60)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: CAM_EASE });
    // ölçek log uzayında: yakınlaşma algısal olarak eşit hızda
    const s = Math.exp(Math.log(a.s) + (Math.log(b.s) - Math.log(a.s)) * t);
    v = { at: f, s, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  }
  const hw = VW / 2 / v.s, hh = VH / 2 / v.s;
  return { ...v, x: clampN(v.x, hw, VW - hw), y: clampN(v.y, hh, VH - hh) };
}

function cursorAt(f: number) {
  let i = 0;
  while (i + 1 < WAYS.length && WAYS[i + 1].at <= f) i++;
  const b = WAYS[i];
  if (i === 0) return { x: b.x, y: b.y };
  const a = WAYS[i - 1];
  const t = interpolate(f, [b.at, b.at + (b.dur ?? 45)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: CUR_EASE });
  // hafif kavis: el hareketi düz çizgi değildir
  const dx = b.x - a.x, dy = b.y - a.y;
  const mx = (a.x + b.x) / 2 - dy * 0.12, my = (a.y + b.y) / 2 + dx * 0.12;
  const u = 1 - t;
  return { x: u * u * a.x + 2 * u * t * mx + t * t * b.x, y: u * u * a.y + 2 * u * t * my + t * t * b.y };
}

const CLICKS = WAYS.filter((w) => w.click !== undefined).map((w) => ({ at: w.click as number }));
const beatAt = (f: number) => { let i = 0; while (i + 1 < BEATS.length && BEATS[i + 1].from <= f) i++; return i; };

const Chapter: React.FC<{ n: string; title: string; sub: string; len: number }> = ({ n, title, sub, len }) => {
  const num = useFadeUp(0, len - 16);
  return (
    <div style={{ position: "absolute", left: WX, top: WY + VH + 30, display: "flex", alignItems: "baseline", gap: 22 }}>
      <span style={{ ...num, fontFamily: mono, fontSize: 22, color: C.accent }}>{n}</span>
      <Words text={title} start={4} out={len - 18} size={32} stagger={3} />
      <Words text={sub} start={14} out={len - 18} size={24} weight={400} color={C.text2} stagger={2} tracking="-0.01em" />
    </div>
  );
};

// 21-71 sn: gerçek arayüz çekimleri, pencere + yay animasyonlu otomatik yakınlaşma + yumuşatılmış imleç.
export const Demo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const cam = camAt(frame);
  const cur = cursorAt(frame);
  const bi = beatAt(frame);

  const enter = spring({ frame, fps, config: { damping: 200 }, durationInFrames: 60 });
  const win = `perspective(2400px) translateY(${(1 - enter) * 90}px) rotateX(${(1 - enter) * 16}deg) scale(${0.9 + enter * 0.1})`;

  const tx = VW / 2 - cam.x * cam.s, ty = VH / 2 - cam.y * cam.s;
  const cx = (cur.x - cam.x) * cam.s + VW / 2 + Math.sin(frame / 37) * 1.2;
  const cy = (cur.y - cam.y) * cam.s + VH / 2 + Math.cos(frame / 43) * 1.2;

  let press = 1, ripple: number | null = null, pressBox: { o: number; b: { x: number; y: number; w: number; h: number } } | null = null;
  for (const c of CLICKS) {
    const d = frame - c.at;
    if (d > -8 && d < 24) press = Math.min(press, 1 - 0.2 * Math.exp(-((d - 2) ** 2) / 18));
    if (d >= 0 && d < 30) ripple = d / 30;
    if (d >= 0 && d < 20) {
      const b = shot(BEATS[beatAt(c.at)].shot).click;
      if (b) pressBox = { o: (1 - d / 20) * 0.16, b };
    }
  }
  const curScale = Math.sqrt(cam.s) * press;
  const curIn = interpolate(frame, [20, 50], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const tag = useFadeUp(30);

  return (
    <AbsoluteFill style={{ background: C.bg }}>
      {UI_IS_PREVIEW && <div style={{ ...tag, position: "absolute", right: WX, top: 16, fontFamily: mono, fontSize: 17, color: C.text3 }}>arayüz önizlemesi · örnek veri</div>}
      <div style={{ position: "absolute", left: WX, top: WY, width: VW, height: VH, transform: win, transformOrigin: "50% 100%" }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: 18, boxShadow: "0 50px 120px rgba(0,0,0,0.6), 0 12px 30px rgba(0,0,0,0.4)" }} />
        <div style={{ position: "absolute", inset: 0, borderRadius: 18, overflow: "hidden", border: `1px solid ${C.lineStrong}`, background: C.bg }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: VW, height: VH, transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${cam.s})` }}>
            {BEATS.map((b, i) => {
              if (i < bi - 1 || i > bi) return null;
              const o = i === 0 ? 1 : interpolate(frame, [b.from, b.from + 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
              return <Img key={b.shot} src={staticFile(shot(b.shot).file)} style={{ position: "absolute", left: 0, top: 0, width: VW, height: VH, opacity: o }} />;
            })}
            {pressBox && <div style={{ position: "absolute", left: pressBox.b.x, top: pressBox.b.y, width: pressBox.b.w, height: pressBox.b.h, borderRadius: 10, background: "#fff", opacity: pressBox.o }} />}
          </div>
          <div style={{ position: "absolute", left: cx, top: cy, opacity: curIn }}>
            {ripple !== null && <Ripple t={ripple} />}
            <div style={{ position: "absolute", left: -3, top: -2, transform: `scale(${curScale})`, transformOrigin: "3px 2px" }}><CursorArrow /></div>
          </div>
        </div>
      </div>
      {CHAPTERS.map((c, i) => {
        const end = i + 1 < CHAPTERS.length ? CHAPTERS[i + 1].from : durationInFrames;
        return (
          <Sequence key={c.n} from={c.from} durationInFrames={end - c.from} layout="none">
            <Chapter n={c.n} title={c.title} sub={c.sub} len={end - c.from} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
