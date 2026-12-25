// Render stills of the opening frame from the live 3D scene:
//   public/gearbox-poster.webp   shown when there's no WebGL or no JavaScript
//   src/assets/og/gearbox.jpg    background of the share card (app/opengraph-image.tsx)
// Regenerate them after visual changes to the gearbox (CLAUDE.md 7.7).
//
// Usage: npm run build, then `npx next start --port 3100` in one terminal and
//        `node scripts/render-poster.mjs` in another.
// Needs Chrome installed (Playwright channel "chrome") for real GPU rendering.

import { createRequire } from "node:module";
import { chromium } from "@playwright/test";

const require = createRequire(import.meta.url);
const sharp = require(require.resolve("sharp", { paths: [require.resolve("next")] }));

const browser = await chromium.launch({ channel: "chrome" });

async function still(width, height) {
  // Reduced motion gives one settled frame of the hero, with nothing moving.
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  await page.goto("http://localhost:3100");
  await page.locator(".gearbox-stage.opacity-100 canvas").waitFor({ timeout: 30000 });
  await page.addStyleTag({
    content: `body * { visibility: hidden !important; }
      .gearbox-stage, .gearbox-stage canvas { visibility: visible !important; }`,
  });
  await page.waitForTimeout(1500);
  const png = await page.screenshot();
  await page.close();
  return sharp(png);
}

const poster = await (await still(1440, 900)).resize(1600).webp({ quality: 80, effort: 6 }).toFile("public/gearbox-poster.webp");
console.log("public/gearbox-poster.webp", Math.round(poster.size / 1024) + "KB");
const card = await (await still(1200, 630)).resize(1200, 630).jpeg({ quality: 84, mozjpeg: true }).toFile("src/assets/og/gearbox.jpg");
console.log("src/assets/og/gearbox.jpg", Math.round(card.size / 1024) + "KB");
await browser.close();
