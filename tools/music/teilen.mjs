#!/usr/bin/env node
/**
 * Eigene Vorschau je Song: public/music/vol-NNN/NN/index.html und og.jpg.
 *
 *     node tools/music/teilen.mjs            alle Alben
 *     node tools/music/teilen.mjs 002        nur VOL. 002
 *
 * Facebook, WhatsApp und Co. führen kein JavaScript aus. Damit ein geteilter
 * Song mit SEINEM Titel erscheint und nicht mit dem Album, braucht er eine
 * eigene Seite mit eigenen Angaben. Besucher leitet sie auf `/#music-NNN-NN`
 * weiter; dort steht der Song spielbereit in der Player-Leiste.
 *
 * Nach jeder Änderung an Titeln, Reihenfolge oder Cover neu laufen lassen. Die
 * Titel kommen aus alben.ts, die Bilder zeichnet das Chrome von Puppeteer:
 * Es setzt auch Chinesisch und Hindi richtig, Pillow nicht.
 */
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import puppeteer from "puppeteer";
import { createServer } from "vite";

const WEB = resolve(import.meta.dirname, "../..");
const nur = process.argv[2];

const vite = await createServer({
   root: WEB, server: { middlewareMode: true }, appType: "custom", logLevel: "error",
   optimizeDeps: { noDiscovery: true, include: [] },
});
const { ALBEN } = await vite.ssrLoadModule("/src/pages/music/alben.ts");
await vite.close();

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;")
   .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const zeit = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

const schrift = (await readFile(join(WEB,
   "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2"))).toString("base64");

function bild(album, tr, cover) {
   const [a, b, c, akzent] = album.farben;
   const balken = tr.wellen.filter((_, i) => i % 2 === 0).map((v, i) => {
      const h = Math.max(4, v * 90);
      return `<rect x="${i * 7}" y="${(90 - h) / 2}" width="4" height="${h}" rx="2"/>`;
   }).join("");
   return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: Inter; src: url(data:font/woff2;base64,${schrift}); font-weight: 100 900; }
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; overflow: hidden; background: #060610; color: #fff;
   font-family: Inter, "Microsoft YaHei", "Nirmala UI", "Segoe UI", sans-serif; position: relative; }
.grund { position: absolute; inset: -80px; background: url(${cover}) center/cover;
   filter: blur(40px) brightness(.34); }
.cover { position: absolute; left: 45px; top: 45px; width: 540px; height: 540px; border-radius: 14px;
   box-shadow: 0 24px 70px rgba(0,0,0,.65); }
.text { position: absolute; left: 630px; right: 45px; top: 45px; height: 540px;
   display: flex; flex-direction: column; justify-content: center; }
.oben { font-size: 25px; font-weight: 700; letter-spacing: .1em; color: ${akzent}; }
#titel { font-weight: 800; font-size: 76px; line-height: 1.12; margin: 20px 0 16px; overflow-wrap: break-word; }
#titel small { display: block; font-size: .56em; font-weight: 700; margin-top: 8px; color: rgba(255,255,255,.88); }
.wer { font-size: 29px; font-weight: 600; color: rgba(255,255,255,.82); margin-bottom: 36px; }
</style></head><body><div class="grund"></div><img class="cover" src="${cover}">
<div class="text"><div class="oben">VOL. ${album.nr} · TRACK ${tr.nr}</div>
<div id="titel" lang="${tr.sprache}">${esc(tr.titel).replace(/ (\([^)]*\))$/, "<small>$1</small>")}</div>
<div class="wer">VidiVerify · ${zeit(tr.dauer)}</div>
<svg width="525" height="85" viewBox="0 0 557 90"><defs><linearGradient id="g" gradientUnits="userSpaceOnUse"
 x1="0" x2="557"><stop stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/>
</linearGradient></defs><g fill="url(#g)">${balken}</g></svg></div></body></html>`;
}

function seite(album, tr) {
   const adresse = `https://vidiverify.de/music/vol-${album.nr}/${tr.nr}`;
   const hash = `#music-${album.nr}-${tr.nr}`;
   const titel = esc(`${tr.titel} | VidiVerify`);
   const name = album.name ? `VOL. ${album.nr} ${album.name}` : `VOL. ${album.nr}`;
   const text = esc(`Track ${tr.nr} aus FEEL THE SOUND - ${name}. Reinhören und kostenlos herunterladen.`);
   return `<!doctype html>
<html lang="de">
   <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <!-- Erzeugt von tools/music/teilen.mjs - nicht von Hand ändern. -->
      <title>${titel}</title>
      <meta name="description" content="${text}" />
      <link rel="canonical" href="https://vidiverify.de/music/vol-${album.nr}" />
      <meta name="theme-color" content="#060610" />

      <meta property="og:type" content="music.song" />
      <meta property="og:url" content="${adresse}" />
      <meta property="og:site_name" content="VidiVerify" />
      <meta property="og:locale" content="de_DE" />
      <meta property="og:title" content="${titel}" />
      <meta property="og:description" content="${text}" />
      <meta property="og:image" content="${adresse}/og.jpg" />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content="${esc(`Cover von FEEL THE SOUND - VOL. ${album.nr} mit dem Titel ${tr.titel}`)}" />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content="${titel}" />
      <meta name="twitter:description" content="${text}" />
      <meta name="twitter:image" content="${adresse}/og.jpg" />

      <link rel="icon" type="image/svg+xml" href="/logo.svg" />
      <link rel="icon" type="image/png" sizes="32x32" href="/logo.png" />
      <noscript><meta http-equiv="refresh" content="0;url=/${hash}" /></noscript>
      <style>
         body { margin: 0; background: #060610; display: flex; align-items: center; justify-content: center; min-height: 100vh; font-family: system-ui, sans-serif; color: #6e6e90; font-size: 13px; }
      </style>
   </head>
   <body>
      <span>Weiterleitung …</span>
      <script>window.location.replace("/" + (window.location.search || "") + "${hash}");</script>
   </body>
</html>
`;
}

const browser = await puppeteer.launch({ headless: true });
try {
   const page = await browser.newPage();
   await page.setViewport({ width: 1200, height: 630 });
   for (const album of ALBEN) {
      if (nur && album.nr !== nur) continue;
      const ordner = join(WEB, "public/music", `vol-${album.nr}`);
      // Seiten entfallener Tracks: 404.html führt solche Links zum Album.
      const nummern = new Set(album.tracks.map((t) => t.nr));
      for (const d of await readdir(ordner, { withFileTypes: true })) {
         if (d.isDirectory() && /^\d{2}$/.test(d.name) && !nummern.has(d.name)) {
            await rm(join(ordner, d.name), { recursive: true });
         }
      }
      const cover = "data:image/jpeg;base64," + (await readFile(join(ordner, "cover.jpg"))).toString("base64");
      for (const tr of album.tracks) {
         const ziel = join(ordner, tr.nr);
         await mkdir(ziel, { recursive: true });
         await writeFile(join(ziel, "index.html"), seite(album, tr));
         await page.setContent(bild(album, tr, cover), { waitUntil: "load" });
         await page.evaluate(async () => {
            await document.fonts.ready;
            // Lange Titel kleiner, bis sie in drei Zeilen und die Breite passen.
            const el = document.getElementById("titel");
            let g = 76;
            while (g > 40 && (el.scrollWidth > el.clientWidth || el.offsetHeight > 3 * g * 1.12 + 2)) {
               el.style.fontSize = `${--g}px`;
            }
         });
         await page.screenshot({ path: join(ziel, "og.jpg"), type: "jpeg", quality: 86 });
         console.log(album.nr, tr.nr, tr.titel);
      }
   }
} finally {
   await browser.close();
}
