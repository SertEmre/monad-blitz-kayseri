// `npm run kareler [cikti-klasoru]`: her sahneden temsilî kareleri PNG olarak çıkarır (tek bundle).
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { mkdirSync } from "node:fs";
import path from "node:path";

const OUT = process.argv[2] ?? "C:/Users/Emre/Desktop/mbk-wt/video-cikti/kareler";
const KARELER = {
  "01-acilis-kilit": 300, "02-acilis-slogan": 470, "03-problem-1": 700, "04-problem-2": 1000, "05-problem-3": 1170,
  "06-demo-sihirbaz": 1340, "07-demo-onay-adimi": 1900, "08-demo-412ms": 2200, "09-demo-sicil": 2880, "10-demo-kefil-tikla": 3080,
  "11-demo-odendi": 3700, "12-demo-temerrut": 3950, "13-demo-hesap": 4150, "14-neden-monad": 4440, "15-neden-limit": 4860, "16-kapanis": 5330,
};
mkdirSync(OUT, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const composition = await selectComposition({ serveUrl, id: "Kefalet90", chromiumOptions: { gl: "angle" } });
for (const [ad, frame] of Object.entries(KARELER)) {
  await renderStill({ serveUrl, composition, frame, output: path.join(OUT, `${ad}.png`), chromiumOptions: { gl: "angle" } });
  console.log(`✓ ${ad} (${frame})`);
}
