// `npm run kayit`: senaryo.mjs adımlarını Playwright ile oynatır, public/kayit/ altına PNG + manifest.json yazar.
import { chromium } from "playwright";
import { writeFileSync, mkdirSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { BASE_URL, VIEWPORT, DPR, ADIMLAR } from "./senaryo.mjs";

const OUT = new URL("../public/kayit/", import.meta.url);
mkdirSync(OUT, { recursive: true });

// Playwright'ın beklediği tarayıcı yoksa yerel önbellekteki herhangi bir chromium'u kullan (indirme gerekmez).
function yerelChromium() {
  const root = join(process.env.LOCALAPPDATA ?? "", "ms-playwright");
  if (!existsSync(root)) return undefined;
  for (const d of readdirSync(root).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse()) {
    const exe = join(root, d, "chrome-win64", "chrome.exe");
    if (existsSync(exe)) return exe;
  }
}
let browser;
try { browser = await chromium.launch(); }
catch { browser = await chromium.launch({ executablePath: process.env.KAYIT_CHROME ?? yerelChromium() }); }
const ctx = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: DPR, reducedMotion: "no-preference", colorScheme: "dark" });
const page = await ctx.newPage();
const shots = [];

const box = async (sel, center = false) => {
  if (!sel) return null;
  const loc = page.locator(sel).first();
  try {
    await loc.waitFor({ state: "visible", timeout: 5000 });
    if (center) { await loc.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" })); await page.waitForTimeout(150); }
    else await loc.scrollIntoViewIfNeeded();
    const b = await loc.boundingBox();
    return b && { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) };
  } catch { console.warn(`  ! bulunamadı: ${sel}`); return null; }
};

for (const a of ADIMLAR) {
  if (a.url) { await page.goto(BASE_URL + a.url, { waitUntil: "networkidle" }); }
  // Next.js geliştirme rozeti kayda girmesin
  await page.addStyleTag({ content: "nextjs-portal, [data-nextjs-toast], #__next-build-watcher { display: none !important; }" });
  await page.mouse.move(-10, -10); // gerçek imleç/hover kayıtta görünmesin
  await page.waitForTimeout(900); // giriş animasyonları otursun
  const click = await box(a.click, a.center);
  const focus = await box(a.focus);
  // Önizlemede cüzdan bağlı değil: üst bardaki boş bakiyeyi örnek değerle göster (yalnız video kaydı).
  await page.evaluate(() => {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode()); ) if (/^\s*0 MON\s*$/.test(n.nodeValue ?? "")) n.nodeValue = "12,48 MON";
  });
  await page.waitForTimeout(250);
  const file = `${a.id}.png`;
  await page.screenshot({ path: fileURLToPath(new URL(file, OUT)) });
  shots.push({ id: a.id, file: `kayit/${file}`, click, focus });
  console.log(`✓ ${a.id}`, click ?? focus ?? "");
  if (a.act && a.click) { await page.locator(a.click).first().click(); }
}

writeFileSync(new URL("manifest.json", OUT), JSON.stringify({ baseUrl: BASE_URL, viewport: VIEWPORT, dpr: DPR, recordedAt: new Date().toISOString(), shots }, null, 2));
await browser.close();
console.log(`${shots.length} çekim -> public/kayit/manifest.json`);
