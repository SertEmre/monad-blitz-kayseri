// Demo kurgusu (sahne içi kare, 60 fps). Koordinatlar ekran görüntüsünün CSS pikseli (1440x900).
// Tıklama noktaları kayıt manifest'inden (public/kayit/manifest.json) gelir: yeniden kayıtta kendiliğinden güncellenir.
import manifest from "../../public/kayit/manifest.json";

type Box = { x: number; y: number; w: number; h: number } | null;
type Shot = { id: string; file: string; click: Box; focus: Box };
const shots = manifest.shots as Shot[];
export const shot = (id: string) => {
  const s = shots.find((x) => x.id === id);
  if (!s) throw new Error(`manifest'te çekim yok: ${id}`);
  return s;
};
// imleç ucu öğenin sol-orta bölgesine: ok gövdesi etiketi örtmesin
const center = (b: Box, fx = 720, fy = 450) => (b ? { x: b.x + Math.min(b.w * 0.35, 60), y: b.y + b.h * 0.55 } : { x: fx, y: fy });
export const clickPt = (id: string) => center(shot(id).click ?? shot(id).focus);

export type Beat = { shot: string; from: number };
export type Cam = { at: number; s: number; x: number; y: number; dur?: number };
export type Way = { at: number; x: number; y: number; click?: number; dur?: number };
export type Chapter = { from: number; n: string; title: string; sub: string; key: string };

export const BEATS: Beat[] = [
  { shot: "al-1", from: 0 },
  { shot: "al-2", from: 190 },
  { shot: "al-3", from: 350 },
  { shot: "al-4", from: 520 },
  { shot: "onay-bekliyor", from: 770 },
  { shot: "onay-tamam", from: 900 },
  { shot: "kefil", from: 1290 },
  { shot: "detay-talep", from: 1470 },
  { shot: "detay-sicil", from: 1580 },
  { shot: "detay-borclu", from: 2010 },
  { shot: "detay-odendi", from: 2220 },
  { shot: "kredilerim", from: 2610 },
  { shot: "hesap", from: 2830 },
];

const p = clickPt;
export const CAMS: Cam[] = [
  { at: 0, s: 1, x: 720, y: 450 },
  { at: 40, s: 1.42, x: 720, y: p("al-1").y - 170, dur: 70 },
  { at: 530, s: 1.45, x: 740, y: p("al-4").y - 200, dur: 60 },
  { at: 760, s: 1, x: 720, y: 450, dur: 40 },
  { at: 800, s: 1.9, x: 1225, y: 720, dur: 60 },
  { at: 920, s: 2.05, x: 1225, y: 690, dur: 60 },
  { at: 1225, s: 1, x: 720, y: 450, dur: 60 },
  { at: 1310, s: 1.38, x: 720, y: 640, dur: 60 },
  { at: 1480, s: 1.35, x: 720, y: 560, dur: 60 },
  { at: 1595, s: 1.65, x: 720, y: 690, dur: 60 },
  { at: 1770, s: 1.55, x: 720, y: 480, dur: 60 },
  { at: 1930, s: 1, x: 720, y: 450, dur: 50 },
  { at: 2030, s: 1.5, x: 720, y: 470, dur: 60 },
  { at: 2240, s: 1.7, x: 740, y: 380, dur: 60 },
  { at: 2420, s: 1.75, x: 720, y: 470, dur: 70 },
  { at: 2560, s: 1, x: 720, y: 450, dur: 50 },
  { at: 2630, s: 1.4, x: 720, y: 640, dur: 60 },
  { at: 2840, s: 1.32, x: 1222, y: 450, dur: 60 },
];

export const WAYS: Way[] = [
  { at: 0, x: 1180, y: 1000 },
  { at: 40, x: 600, y: 560, dur: 60 },
  { at: 120, ...p("al-1"), click: 172, dur: 44 },
  { at: 250, ...p("al-2"), click: 330, dur: 40 },
  { at: 410, ...p("al-3"), click: 500, dur: 40 },
  { at: 600, ...p("al-4"), click: 740, dur: 60 },
  { at: 800, x: 1300, y: 820, dur: 60 },
  { at: 1300, x: 760, y: 620, dur: 50 },
  { at: 1370, ...p("kefil"), click: 1450, dur: 50 },
  { at: 1500, ...p("detay-talep"), click: 1560, dur: 40 },
  { at: 1640, x: 1060, y: 712, dur: 60 },
  { at: 1780, ...p("detay-sicil"), click: 1880, dur: 60 },
  { at: 2060, ...p("detay-borclu"), click: 2195, dur: 60 },
  { at: 2280, x: 1000, y: 470, dur: 60 },
  { at: 2440, x: 1000, y: 530, dur: 60 },
  { at: 2660, x: 1010, y: 830, dur: 60 },
  { at: 2860, x: 1300, y: 540, dur: 70 },
];

export const CHAPTERS: Chapter[] = [
  { from: 0, n: "01", title: "Borçlu talep açar", sub: "Tutar, taksit, kefil. %15 teminat kontrata kilitlenir.", key: "%15" },
  { from: 770, n: "02", title: "Onay anı", sub: "İmza, gönderim, makbuz. Süre ekranda milisaniyeyle.", key: "milisaniyeyle." },
  { from: 1290, n: "03", title: "Kefil önce sicile bakar", sub: "İtibar, temerrüt, kaç farklı kefil: hepsi zincirden okunur.", key: "zincirden" },
  { from: 2010, n: "04", title: "Borçlu öder, itibarı artar", sub: "Tümünü öde: teminat geri döner, sonraki prim düşer.", key: "düşer." },
  { from: 2610, n: "05", title: "Sicil herkese açık", sub: "Ödenmeyen kredi kalıcı kırmızı; teminatın %95'i kefile.", key: "kırmızı;" },
];
