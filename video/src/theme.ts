import { loadFont as loadPlex } from "@remotion/google-fonts/IBMPlexSans";
import { loadFont as loadGeist } from "@remotion/google-fonts/GeistMono";

// web/app/globals.css (ux-v3) token'ları ile birebir.
export const C = {
  bg: "#0f1113",
  surface: "#15181b",
  raised: "#1c2024",
  overlay: "#22272c",
  line: "rgba(230,234,238,0.07)",
  lineStrong: "rgba(230,234,238,0.14)",
  text: "#e8eaed",
  text2: "#a7aeb6",
  text3: "#868e97",
  accent: "#8ec5ff",
  accentSoft: "rgba(142,197,255,0.12)",
  paid: "#63c48f",
  def: "#f27a6e",
  pending: "#e2b357",
};

export const plex = loadPlex("normal", { weights: ["400", "500", "600"], subsets: ["latin", "latin-ext"] }).fontFamily;
export const mono = loadGeist("normal", { weights: ["400", "500"], subsets: ["latin", "latin-ext"] }).fontFamily;
